using Application;
using Domain;
using System.Globalization;

var builder = WebApplication.CreateBuilder(args);

// CORS: allow the front-end origin during dev
const string CorsPolicy = "ui";
builder.Services.AddCors(o => o.AddPolicy(CorsPolicy, p =>
    p.WithOrigins(builder.Configuration["Frontend:Origin"] ?? "http://localhost:5173")
     .AllowAnyHeader().AllowAnyMethod()));

// Add services to the container.
// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();
app.UseHttpsRedirection();
app.UseCors(CorsPolicy);

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

var summaries = new[]
{
    "Freezing", "Bracing", "Chilly", "Cool", "Mild", "Warm", "Balmy", "Hot", "Sweltering", "Scorching"
};

// ---- Mock endpoints ----
app.MapGet("/api/digest", () =>
{
    var digest = new MorningDigest(
        DateTime.UtcNow,
        4,
        new()
        {
            new("HSBC Q2 2025 – Negative spike in Q&A", "31% NEG in Q&A", "warning"),
            new("Top emerging theme", "Commercial Real Estate provisioning", "info")
        });
    return Results.Ok(digest);
});

app.MapGet("/api/sentiment", (string bank, string quarter) =>
{
    var series = GenerateSeries(bank, quarter);
    var negatives = GenerateNegatives(bank, quarter);
    var resp = new Application.SentimentResponse(bank, quarter, series, negatives);
    return Results.Ok(resp);
});

app.MapGet("/api/entities/top", (string bank, string quarter) =>
{
    var orgs = new List<TopEntity>
    {
        new("Federal Reserve", "ORG", 12),
        new("IMF", "ORG", 6),
        new("Citi", "ORG", 8)
    };
    var geos = new List<TopEntity>
    {
        new("Hong Kong", "GPE", 15),
        new("UK", "GPE", 9),
        new("USA", "GPE", 7)
    };
    var resp = new EntitiesResponse(bank, quarter, orgs, geos);
    return Results.Ok(resp);
});

// (A) Topics (depends on bank & quarter)
app.MapGet("/api/topics", (string bank, string quarter) =>
{
    var topics = GenerateTopics(bank, quarter);
    var resp = new TopicsResponse(bank, quarter, topics);
    return Results.Ok(resp);
});

// (B) Representative sentences for a specific topic
// usage: GET /api/topics/representatives?bank=HSBC&quarter=2025Q2&topicId=1
app.MapGet("/api/topics/representatives", (string bank, string quarter, int topicId) =>
{
    var reps = GenerateTopicReps(bank, quarter, topicId);
    var resp = new TopicRepsResponse(bank, quarter, reps);
    return Results.Ok(resp);
});

app.MapGet("/api/sentences", (string bank, string quarter, string? section, string label = "negative", int top = 50) =>
{
    // For now, we only mock "negative" sentences; extend as needed
    var baseRows = GenerateNegatives(bank, quarter);
    var filtered = baseRows.Where(r => section == null || r.Section.Equals(section, StringComparison.OrdinalIgnoreCase))
                           .Take(top)
                           .ToList();
    return Results.Ok(filtered);
});

app.MapPost("/api/ask", (dynamic body) =>
{
    // Return a static mocked answer
    var resp = new AskResponse(
        "HSBC reported increased CRE provisioning in Q2 2025 due to higher defaults and market pressures.",
        new()
        {
            new("hsbc_q2_2025", "Q&A", 17, "hsbc_q2_2025_p17_c3"),
            new("hsbc_q2_2025", "CFO Remarks", 9, "hsbc_q2_2025_p09_c2")
        });
    return Results.Ok(resp);
});

// ---- NEW: metadata endpoint ----
app.MapGet("/api/metadata", () =>
{
    var resp = new
    {
        banks = new[] { "HSBC", "JPMorgan", "Citigroup" },
        quarters = GenerateQuarters("2025Q3", "2020Q1") // 2025Q3 → … → 2020Q1 (descending)
    };
    return Results.Ok(resp);
});

// NEW: /api/entities/trend?bank=HSBC&place=Hong%20Kong&lookback=6&latest=2025Q3
app.MapGet("/api/entities/trend", (string bank, string place, int lookback = 6, string latest = "2025Q3") =>
{
    var data = GeneratePlaceTrend(bank, place, lookback, latest);
    return Results.Ok(new { bank, place, latest, lookback, series = data });
});

// ---- End mock endpoints ----

static List<string> GenerateQuarters(string latest = "2025Q3", string oldest = "2020Q1")
{
    // Parse "YYYYQn" into (year, quarter)
    (int y, int q) Parse(string yq) => (int.Parse(yq[..4], CultureInfo.InvariantCulture),
                                        int.Parse(yq[^1].ToString(), CultureInfo.InvariantCulture));

    var (yStart, qStart) = Parse(latest);
    var (yEnd, qEnd) = Parse(oldest);

    var list = new List<string>();
    int y = yStart, q = qStart;
    while (y > yEnd || (y == yEnd && q >= qEnd))
    {
        list.Add($"{y}Q{q}");
        // go to previous quarter
        q--;
        if (q == 0) { q = 4; y--; }
    }
    return list;
}

// helper: quick topic generator based on bank/quarter (mock)
static List<TopicBubble> GenerateTopics(string bank, string quarter)
{
    // Make counts slightly vary by bank/quarter to look real
    int salt = (bank + quarter).GetHashCode();
    int Base(int n) => Math.Abs((salt + n) % 10) + n;

    return new List<TopicBubble> {
        new(1, "CRE provisioning risk", 18 + Base(6)),    // ~24
        new(2, "Inflation pressures",   12 + Base(6)),    // ~18
        new(3, "Liquidity funding",      8 + Base(4)),    // ~12
        new(4, "Capital adequacy",       6 + Base(3)),    // ~9
    };
}

// helper: representative sentences per topic (mock)
static TopicRepresentative GenerateTopicReps(string bank, string quarter, int topicId)
{
    var label = topicId switch
    {
        1 => "CRE provisioning risk",
        2 => "Inflation pressures",
        3 => "Liquidity funding",
        4 => "Capital adequacy",
        _ => "Miscellaneous"
    };

    var reps = new List<RepresentativeSentence>();
    // Simple canned examples (you can branch by bank/quarter if you like)
    if (topicId == 1)
    {
        reps.Add(new RepresentativeSentence(9001, "Q&A", 17, "Commercial real estate exposures continue to require provisioning, especially in Hong Kong."));
        reps.Add(new RepresentativeSentence(9002, "CFO Remarks", 9, "Provisioning for office portfolios increased versus prior quarter due to sustained stress."));
    }
    else if (topicId == 2)
    {
        reps.Add(new RepresentativeSentence(9011, "CFO Remarks", 6, "Inflationary pressures persisted, impacting cost of risk and operating expenses."));
    }
    else if (topicId == 3)
    {
        reps.Add(new RepresentativeSentence(9021, "Management Intro", 4, "We maintained high-quality liquidity buffers amid market volatility."));
    }
    else
    {
        reps.Add(new RepresentativeSentence(9031, "Q&A", 21, "Capital ratios remain above regulatory minima with buffers intact."));
    }

    return new TopicRepresentative(topicId, label, reps);
}

// --- Helpers: build different mock outputs per bank/quarter ---

static (double pos, double neu, double neg) SectionSentiment(string bank, string quarter, string section)
{
    // Make a stable-but-different spread for each bank/quarter/section
    var seed = HashCode.Combine(bank, quarter, section);
    var r = new Random(seed);
    // Bias each section slightly differently:
    var baseNeg = section switch
    {
        "Q&A" => 0.22 + r.NextDouble() * 0.15,        // Q&A tends to be more negative
        "CFO Remarks" => 0.12 + r.NextDouble() * 0.12,
        _ => 0.08 + r.NextDouble() * 0.08
    };
    var neg = Math.Min(0.45, Math.Max(0.05, baseNeg));
    var neu = Math.Min(0.8 - neg, 0.25 + r.NextDouble() * 0.25);
    var pos = Math.Max(0.05, 1.0 - neu - neg);
    return (Math.Round(pos, 2), Math.Round(neu, 2), Math.Round(neg, 2));
}

static List<SentimentPoint> GenerateSeries(string bank, string quarter)
{
    var sections = new[] { "Management Intro", "CFO Remarks", "Q&A" };
    return sections.Select(s => {
        var (p, n, u) = SectionSentiment(bank, quarter, s);
        return new SentimentPoint(s, p, n, u); // positive, neutral, negative
    }).ToList();
}

static List<NegativeSentence> GenerateNegatives(string bank, string quarter)
{
    // Provide realistic, bank/quarter-specific text
    var sentences = new List<NegativeSentence>();
    void Add(long id, string section, int page, string text) =>
        sentences.Add(new NegativeSentence(id, section, page, text));

    switch (bank.ToUpperInvariant())
    {
        case "HSBC":
            if (quarter is "2025Q3" or "2025Q2")
            {
                Add(101, "Q&A", 17, "Commercial real estate exposures continue to require provisioning, especially in Hong Kong.");
                Add(102, "CFO Remarks", 9, "Provisioning for office portfolios increased versus the prior quarter due to sustained stress.");
                Add(103, "Q&A", 18, "China-related headwinds remain a drag on near-term asset quality.");
            }
            else
            {
                Add(111, "Q&A", 15, "CRE outlook remains cautious as refinancing risks persist.");
                Add(112, "CFO Remarks", 8, "Credit costs are expected to remain elevated in the near term.");
            }
            break;

        case "JPMORGAN":
        case "JPM":
            if (quarter is "2025Q3" or "2025Q2")
            {
                Add(201, "Q&A", 14, "Early-stage delinquencies in card are normalizing above pre-pandemic levels.");
                Add(202, "CFO Remarks", 7, "Funding costs remain a headwind despite deposit mix improvements.");
                Add(203, "Q&A", 16, "Office CRE remains pressured in select coastal markets.");
            }
            else
            {
                Add(211, "Q&A", 13, "Consumer charge-off rates are expected to tick higher into year-end.");
                Add(212, "CFO Remarks", 6, "Macro uncertainty continues to weigh on outlook.");
            }
            break;

        case "CITIGROUP":
        case "CITI":
            if (quarter is "2025Q3" or "2025Q2")
            {
                Add(301, "Q&A", 12, "Market volatility in FX impacted client activity and spreads.");
                Add(302, "CFO Remarks", 9, "Restructuring costs and risk-weighted asset inflation pressured returns.");
                Add(303, "Q&A", 13, "Emerging markets credit conditions remain uneven.");
            }
            else
            {
                Add(311, "Q&A", 11, "Corporate lending pipeline remains cautious amid rate uncertainty.");
                Add(312, "CFO Remarks", 8, "Investment banking fee recovery slower than expected.");
            }
            break;

        default:
            Add(401, "Q&A", 10, "Idiosyncratic credit risks remain elevated in select portfolios.");
            Add(402, "CFO Remarks", 5, "Operating leverage delayed by higher expenses.");
            break;
    }

    // Make pages slightly vary by quarter (stable variance)
    var salt = Math.Abs(HashCode.Combine(bank, quarter)) % 3;
    return sentences.Select(s =>
        new NegativeSentence(s.SentenceId, s.Section, s.Page + salt, s.Text)
    ).ToList();
}

// Helper: generate descending quarters like 2025Q3 → … → 2024Q2
static List<string> LastNQuarters(int n, string latest = "2025Q3")
{
    (int y, int q) Parse(string yq) => (int.Parse(yq[..4], CultureInfo.InvariantCulture),
                                        int.Parse(yq[^1].ToString(), CultureInfo.InvariantCulture));
    var (y, q) = Parse(latest);
    var list = new List<string>();
    for (int i = 0; i < n; i++)
    {
        list.Add($"{y}Q{q}");
        q--; if (q == 0) { q = 4; y--; }
    }
    return list; // already descending
}

// Fake generator: mentions of a place per quarter (stable by bank/place)
static List<object> GeneratePlaceTrend(string bank, string place, int n = 6, string latest = "2025Q3")
{
    var quarters = LastNQuarters(n, latest); // ["2025Q3","2025Q2",...]
    var salt = Math.Abs(HashCode.Combine(bank.ToUpperInvariant(), place.ToUpperInvariant()));
    var rnd = new Random(salt);

    // bias by place to look realistic
    int baseLevel = place.ToUpperInvariant() switch
    {
        "HONG KONG" => 10,
        "USA" or "UNITED STATES" => 8,
        "UK" or "UNIT KINGDOM" or "UNITED KINGDOM" => 7,
        _ => 5
    };

    return quarters.Select((qtr, idx) =>
    {
        // slight up/down trend with noise
        var drift = (quarters.Count - idx) / 3.0; // older → smaller
        var value = Math.Max(1, baseLevel + (int)Math.Round(drift + rnd.NextDouble() * 4));
        return new { quarter = qtr, value };
    }).ToList<object>();
}

app.Run();
