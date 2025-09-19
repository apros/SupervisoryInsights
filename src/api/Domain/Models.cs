using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain;

public record DigestItem(string Title, string Detail, string Severity);
public record MorningDigest(DateTime Date, int NewFilings, List<DigestItem> Highlights);

public record SentimentPoint(string Section, double Positive, double Neutral, double Negative);
public record NegativeSentence(long SentenceId, string Section, int Page, string Text);

public record TopEntity(string Name, string Type, int Count); // Type: ORG/GPE/etc.
public record TopicBubble(int TopicId, string Label, int Count);

public record Citation(string DocId, string Section, int Page, string ChunkId);
public record AskResponse(string Answer, List<Citation> Citations);

// For representative sentences per topic
public record TopicRepresentative(
    int TopicId,
    string Label,
    List<RepresentativeSentence> Sentences
);
public record RepresentativeSentence(
    long SentenceId,
    string Section,
    int Page,
    string Text
);
