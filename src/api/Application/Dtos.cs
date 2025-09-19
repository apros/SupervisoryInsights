using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application;

public record SentimentResponse(string Bank, string Quarter, List<Domain.SentimentPoint> Series, List<Domain.NegativeSentence> TopNegatives);
public record EntitiesResponse(string Bank, string Quarter, List<Domain.TopEntity> TopOrgs, List<Domain.TopEntity> TopGeos);
public record TopicsResponse(string Bank, string Quarter, List<Domain.TopicBubble> Topics);
public record TopicRepsResponse(string Bank, string Quarter, Domain.TopicRepresentative Data);