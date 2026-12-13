from wsgiref.simple_server import make_server
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
import json
import os

analyzer = SentimentIntensityAnalyzer()


def application(environ, start_response):
    path = environ['PATH_INFO']
    if not path.startswith('/analyze/'):
        start_response('404 Not Found', [('Content-Type', 'application/json')])
        return [b'{}']
    score = analyzer.polarity_scores(path[len('/analyze/'):])['compound']
    label = 'positive' if score >= 0.05 else 'negative' if score <= -0.05 else 'neutral'
    start_response('200 OK', [('Content-Type', 'application/json')])
    return [json.dumps({'sentiment': label, 'score': score}).encode()]


if __name__ == '__main__':
    make_server('127.0.0.1', int(os.getenv('PORT', '5050')), application).serve_forever()
