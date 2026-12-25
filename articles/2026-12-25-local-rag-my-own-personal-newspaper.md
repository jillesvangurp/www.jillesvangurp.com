---
title: Local Rag, my own personal newspaper
author: Jilles van Gurp
published: true
description: I miss Google Reader. So I built myself an RSS reader and put a few local AI models to work figuring out what I might want to read.
tags: local rag, rss, atom, google reader, mastodon, bluesky, youtube, querylight, search, ai, ollama, mcp, open source
---

Back in December 2006 I [wrote about dumping Bloglines for Google Reader](/blog/2006-12-11-dumping-bloglines-for-google-reader). Apparently I felt the need to explain in quite a bit of detail how I liked to skim the headlines, middle click on the stuff I wanted to read and then mark the whole lot as read.

Twenty years later, that's still pretty much how I like to read my news.

Like everybody else, I'm fed up with a handful of big corporations in Silicon Valley deciding what I get to see in my news and social media feeds. So, over the last few days I've been having some fun building my own news reader. I've called it [Local Rag](https://github.com/jillesvangurp/local-rag).

You can run it on your laptop or on your own server and use it with a browser. By default it runs on the BLOG port (6078), because why not ;-).

I miss Google Reader. So I added that as well. I even put in the keyboard shortcuts.

[![Rag Reader with my news subscriptions on the left and the latest headlines on the right](/static/local-rag/reader.webp)](/static/local-rag/reader.webp)

## RSS is not dead!

Quite a few of the sites I like to visit have perfectly good RSS or Atom feeds. Just paste the URL of the site into Local Rag and it will try to find the feed for you.

No RSS feed? No problem. Have a look at [the list of articles on this blog](/blog/). It's a bunch of links in reverse chronological order. How hard can it be to extract those links from the HTML? That's exactly what Local Rag tries to do if it can't find a feed.

Of course, everybody has their own ideas about how to structure their HTML. In the past I'd have thought twice about writing and maintaining a bespoke parser for each and every website I wanted to follow. These days I can just ask my AI to have a look at the HTML and write one for me.

Often all you need is a CSS selector. For this blog, `#main-content li a` does the trick. You can paste that into Local Rag along with the URL and preview the articles it finds. You can even subscribe to just the bit of a website that interests you. And once you've figured out which links to extract, you don't need to involve an LLM every time you check for new stuff.

I still prefer RSS. For one thing, if somebody redesigns their website, there's a pretty good chance the feed will still work.

One of the reasons I follow people on Mastodon and Bluesky is that they tend to post links to interesting stuff. So I added support for following them in Local Rag and a separate view that just shows me the links they share. I can even limit that to links that more than one person thought were worth sharing.

And did you know you can subscribe to YouTube channels with an RSS reader? I now have 148 YouTube subscriptions in Local Rag. I've also taken the liberty of filtering out YouTube Shorts.

## My own personal editor

There's a slight problem with the above screenshot. I have 4,394 unread items.

As I pointed out [a couple of days ago](/blog/2026-12-23-the-last-two-years-in-review), I managed to publish all of one article on this blog between Christmas 2024 and writing my two-year review. If you bothered to subscribe to my blog, presumably you'd like to know when I finally get around to writing something. The Frankfurter Allgemeine Zeitung (FAZ) can easily push that article off your screen while you're having breakfast.

So, I actually do want an algorithm to decide what to show me. I'd quite like to be in charge of it though.

In Neal Stephenson's [*Fall, or Dodge in Hell*](https://www.nealstephenson.com/fall%2C-or-dodge-in-hell.html) people hire editors to filter their feeds for them. I quite like that idea. And as it happens I have a perfectly good laptop that ought to be able to do some of that for me.

Local Rag takes into account how often people publish and how much of what they publish I end up reading. I can override that. If I set a blog to *Never miss*, I get every unread post in my *For you* feed. If I set the FAZ to *Highlights only*, it gets one slot at a time.

It also matters what they've published. A long article on how to implement a search engine might still interest me several months from now. The news that the S-Bahn isn't running is of considerable interest to me if I'm about to leave the house and pretty useless to me tomorrow. So, by default, news drops out of *For you* after four days. Long articles get 90 days.

Figuring out what's local news is a surprisingly interesting problem as well. I live in Berlin. If the German chancellor meets the French president here, I'd expect to read about that under *World & politics*. If they close off half the city for the occasion, I'd like to know about that under *Berlin*. Local Rag tries to figure this out and occasionally gets it wrong.

[![The News Map showing where stories from the last seven days took place, with shortcuts for Berlin, Germany and the Netherlands](/static/local-rag/map.webp)](/static/local-rag/map.webp)

You can browse the news on a map, get a morning edition based on whether you have five minutes or three quarters of an hour to spare, or follow a developing story and ask what has changed since you last looked at it.

And of course, if you are going to call the thing Local Rag, you have to have a newspaper.

[![The Christmas Day edition of Local Rag with headlines in German, Dutch and English](/static/local-rag/paper.webp)](/static/local-rag/paper.webp)

## Ask AI

I read quite a bit of stuff in English, Dutch and German. If your German is a bit rusty, you can get Local Rag to translate the headline, the summary or the whole article into English. If, like me, you are occasionally too lazy to read the whole thing in any language, there's a *TL;DR* button.

What I find a lot more interesting is being able to have a discussion about what I'm reading. For example, I came across [this article in the FAZ](https://www.faz.net/aktuell/wirtschaft/klima-nachhaltigkeit/ueber-negativemissionen-wird-zu-wenig-geredet-201781280.html) about removing CO₂ from the atmosphere. OK, so why don't we just keep burning fossil fuels and take the CO₂ out of the atmosphere afterwards? And what do we do with all that CO₂ once we've got it out?

[![Ask AI answering two questions in English about a German FAZ article on removing CO₂ from the atmosphere](/static/local-rag/ask-ai.webp)](/static/local-rag/ask-ai.webp)

The nice thing is that I don't have to copy and paste the article into a chat window. Local Rag already has the text. And it has several thousand other articles that it can search through as well. Who else has written about this? Do they agree? I can click on the references in the answer, read what the others have to say and come back to the discussion.

And if the answer is that hardly anybody I subscribe to writes about this stuff, I can ask it to suggest a few publications that do. It knows what I'm already subscribed to. I can preview a feed to see what's in it before adding it.

The models doing all this run on my laptop using [Ollama](https://ollama.com/). That's Qwen answering my questions in the screenshot.

## Organizing the mess

Just because we have AI doesn't mean it's always the smart thing to use. Sometimes a rule engine is good enough. No need to boil the oceans fetching a few RSS feeds.

If the FAZ is kind enough to put `/sport/` in the URL of an article, I don't need an LLM to figure out that it's about sports. And I already know I couldn't care less.

[![The first four rules for the FAZ in Local Rag, with the number of articles each rule matches](/static/local-rag/faz-rules.webp)](/static/local-rag/faz-rules.webp)

The first rule tags those articles with `#sports`. The second one catches things like *Bundesliga* and *Formel 1* in the headline. A bit further down there's a rule that marks the whole lot as read. In between, there's one that makes sure the Eurovision Song Contest doesn't get classified as a sport.

Figuring out whether an article in the *Politik* section is about a meeting of the German cabinet or the latest antics of the Berlin city council is a bit more involved. That's where a local model comes in handy. I also use it to separate news from opinion, tag articles and make an educated guess as to how important they are to me. Articles about *künstliche Intelligenz*, *kunstmatige intelligentie* and *artificial intelligence* all end up with the same English tag.

One of the things I'm playing with is getting the AI to tune the built-in rule engine automatically. If you enable automatic review, Local Rag tries out new rules on incoming articles and compares the results with what the model comes up with. If they agree often enough, it can let the rule do the work and just ask the model occasionally to see if they still agree. So I'm using AI to figure out where I can get away with using less AI.

## Search

I mentioned my little search engine [Querylight](https://github.com/formation-res/querylight-ts) in my previous article. I'm using pretty much everything I've put in there over the last few years. There's good old-fashioned lexical search (BM25), semantic search using embeddings and a combination of the two. The embeddings also come in handy for figuring out that several newspapers are covering the same story in different languages.

One of my favorite features in Elasticsearch is aggregations. So, of course I implemented those in Querylight as well.

[![Querylight aggregations in All stories with the date range set to seven days and the priority slider set to Read first](/static/local-rag/explore.webp)](/static/local-rag/explore.webp)

I've moved the priority slider all the way to the right and limited things to the last seven days. Apparently I need to read 579 articles *first*. There's some room for improvement here. Clicking on the artificial intelligence tag gets me down to 34. As you fiddle with the sliders and tags, Querylight recalculates the counts and the histograms for everything that matches, including the stuff you haven't scrolled down to yet.

## Bring your own AI

If the local models aren't up to the job, you can hook up ChatGPT, Claude, Codex or pretty much any other AI tool that supports the Model Context Protocol. I added an [MCP server](https://github.com/jillesvangurp/local-rag#connect-an-assistant) that gives them access to the same tools the built-in chat uses. Of course, if you use a hosted AI, whatever it retrieves from your reader can end up with the provider.

For example, I can ask my agent to go through the links people shared on Mastodon and Bluesky in the last week. Which blogs do several of them keep linking to that I'm not subscribed to yet? Show me a few articles from each. I can then tell it to subscribe to the ones I like.

Or I can give it a little job to do on my Berlin feeds.

> I want to know when there's going to be a public transport strike. I couldn't care less about football. Have a look at my subscriptions, suggest some rules and show me what would have ended up at the top of my list last week and what I'd have missed.

That last bit is quite useful to check before letting it change the rules.

## Try it yourself

You can [download the source code](https://github.com/jillesvangurp/local-rag/archive/refs/heads/main.zip) or clone the repository and [build Local Rag yourself](https://github.com/jillesvangurp/local-rag#from-source). It's MIT licensed and very much a work in progress. You don't need any AI models to read your feeds or do keyword searches.

Of course, if you use my defaults, you now have some Dutch guy in Berlin deciding what you get to read.

You don't have to take [my version of the algorithm](https://github.com/jillesvangurp/local-rag/blob/main/server/rank.ts). Build your own. Or fork Local Rag, tweak it and make it your own.

And if you're thinking that sounds like a lot of coding, I didn't code this either. I told my AI how I like to read the news. Make AI work for you. You do you.

When I switched from Bloglines to Google Reader twenty years ago, I took my subscriptions with me in an OPML file. You can import that same file into Local Rag. And if you find something better, you can take your subscriptions with you again.

RSS is more relevant than ever. Take back control from Silicon Valley. And while you're at it, [subscribe to my blog](/atom.xml). I promise you won't have any trouble keeping up.
