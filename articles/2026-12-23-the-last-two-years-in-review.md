---
title: The last two years in review
author: Jilles van Gurp
published: true
description: What I've been working on at FORMATION and why I keep talking about search when people ask me about AI.
tags: formation, open source, kt-search, querylight, geogeometry, open location hub, search, ai, consulting
---

On Christmas Day 2024 I did a [year in review for kt-search](/blog/2024-12-25-Kt-search-year-in-review). I just realized I've written all of [one blog post](/blog/2026-03-12-escaping-devops-hell-with-codex) here since then. So, time to keep the "tradition" alive and cover two years in one go.

Back in early 2025 I was still consulting. In April that year I became the full-time CTO of [FORMATION](https://tryformation.com/), the startup I've helped build from the ground up since 2020.

## Open Source

As part of my work at FORMATION, I continue to maintain several open source projects. [kt-search](https://github.com/jillesvangurp/kt-search) is still very much alive. We use it ourselves and I've been pushing quite a few AI-assisted PRs lately. I recently migrated our own backend to OpenSearch and in the process vastly improved kt-search's support for OpenSearch.

One thing worth mentioning is [vector search](https://jillesvangurp.github.io/kt-search/manual/KnnSearch.html). I recently added support for all the major OpenSearch APIs for this. You can search with dense and sparse vectors and combine either or both with good old-fashioned keyword search.

If you've ever wondered how much a great white shark costs, have a look at the [kt-search Pet Store demo](https://github.com/jillesvangurp/kt-search/tree/master/petstore-demo).

[![The kt-search Pet Store demo with filters, charts and a decidedly unusual selection of pets](/static/2026-review/kt-search-petstore.webp)](https://github.com/jillesvangurp/kt-search/tree/master/petstore-demo)

An honorable mention goes to [Kotlin4Example](https://github.com/jillesvangurp/kotlin4example), the little library I use to generate manuals for several of my Kotlin projects. The [kt-search manual](https://jillesvangurp.github.io/kt-search/manual/) is one of them. The nice thing is that the code examples are part of my tests. So if I break one, I find out when I build the manual.

A few years ago I started a little hobby project called [Querylight](https://github.com/formation-res/querylight-ts). I wanted a search index that would work in a browser without needing a server. This year I burned quite a few tokens on it and ended up with what is essentially an Elasticsearch-like search engine that runs in your browser. You can try it out using the search box on this website or in the [Querylight demo](https://querylight.tryformation.com/).

Querylight does both lexical and semantic search, with support for sparse and dense vectors. It also does aggregations and you can even use a subset of the Elasticsearch JSON DSL with it. And since Querylight works outside the browser as well, it's pretty handy for building simple web crawlers and knowledge bases with a bit of help from AI. There's a [command line tool](https://github.com/formation-res/querylight-cli) too!

[![Searching the Querylight documentation in the browser](/static/2026-review/querylight-demo.webp)](https://querylight.tryformation.com/)

We're still using [GeoGeometry](https://github.com/jillesvangurp/geogeometry) at FORMATION. I started that project back in 2012 when I was building my first startup. It's grown in bursts over the years. Over the last two years I've mainly focused on modernizing the codebase, filling in a few gaps and fixing a few embarrassing bugs. I've also expanded the GeoJSON support for kotlinx.serialization and added a few algorithms for things like calculating convex hulls.

Early this year I started a new open source project called the [Open Location Hub](https://github.com/Open-Location-Stack/open-location-hub). It's FORMATION's middleware for working with location data from different asset tracking systems.

I got fed up with the lack of openness and progress in this space. Most hardware companies would prefer to license this sort of software and they'd also prefer not to spend a lot of money on it. As far as I could tell, they didn't have a lot of good options. Well, now they do.

We use [Apache Kafka to spread the work across multiple servers](https://openlocationstack.com/news/open-location-hub-0-5-0/), as we explained in a recent blog post. We designed the Hub to scale horizontally, support zero-downtime upgrades and run in a federated setup across multiple sites and regions. The idea is to enable cradle-to-grave tracking of absolutely everything, all the time, everywhere.

## AI

Like a lot of people in this industry, I now lean pretty heavily on AI to build stuff. And I build more stuff than ever. I've launched several [ventures and websites](https://formationxyz.com/mvps/) under the FORMATION XYZ umbrella and done a lot of maintenance on my own open source projects with the help of AI. I no longer limit myself to tech stacks I'm comfortable working with by hand.

A lot of people seem to have either a utopian or a dystopian view of AI. I'm pretty solidly in the middle. I'm a pragmatist and I take life as it comes. AI is a thing now. It does things for me. I have a lot of things I need done. So this is great!

Is it all good all the time? No.

Lately I've been joking that I need a prompt lawyer. If you don't get your prompt *exactly right*, *exactly wrong* is what you get.

Part of learning to work with AI is getting past your own mental blocks, suspending disbelief and taking the occasional leap of faith. Judging by what people are willing to give their AIs access to, some of those leaps involve taking pretty unreasonable security risks.

So a lot of what I'm learning these days is how to keep my AIs in check with skills and harnesses and how to keep the cost under control.

## Consulting

At the beginning of this year we launched our consulting arm, [XYZ by FORMATION](https://formationxyz.com/). So I'm still available for consulting on AI and search. The two topics are very much connected.

[![The XYZ by FORMATION homepage](/static/2026-review/formation-xyz.webp)](https://formationxyz.com/)

A lot of what people want to do with AI involves getting it to work with their company data. Generally that means providing some way to search that data so the AI doesn't have to open documents one by one.

So, the two decades I've spent building search engines come in pretty handy. All the same problems still exist. The difference is that solving them has become a lot more urgent. Search has gone from being a nice-to-have to being mission critical. If your AI can't find what it needs, it's going to struggle to do anything useful for you.

If you keep your documents in Google Drive, Dropbox or any of the other usual places, you're generally stuck with whatever search functionality they expose via their APIs. That's often fairly basic. You can't count on it to understand what your documents are about or to extract and index the structured metadata you care about.

You can see this when you connect an LLM to one of these services. It struggles to find what it needs, compensates by doing very broad searches and wastes a lot of time and tokens in the process. That doesn't really scale. And a lot of the data companies care about is more structured than a bunch of documents in a folder. They need a proper knowledge base.

We help companies figure out how to put AI to use. I see this very much as a consulting problem. A tool is rarely the answer and there's more to AI consulting than throwing some technology over the fence. You need to figure out what the underlying problem is and why it exists. Then you can help people change the way they organize their work to solve it. If you could use some help with that, [get in touch](/#contact).

## What about FORMATION?

I've managed to write quite a bit about what I've been doing at FORMATION without saying much about what's happening with FORMATION itself.

The last few years have been challenging on the customer side. But at this point we're very optimistic about the future. We're in the middle of modernizing our platform and, while we're at it, we've raised our ambitions quite a bit.

As [Alan Kay put it](https://quoteinvestigator.com/2012/09/27/invent-the-future/), "The best way to predict the future is to invent it."

So that's what we're doing. We're building it ourselves.

What exactly are we building? I think that deserves a blog post of its own. Preferably before Christmas 2028.
