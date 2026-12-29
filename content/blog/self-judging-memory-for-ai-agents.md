---
title: "I built a self-judging memory for AI agents. It didn’t work. Here’s what worked."
date: 2026-12-29
summary: "I tested whether AI agents remember better when they judge their own notes. They don't. Here's where the memories really went missing, and the fix that nearly matched full context."
tags: ["ai agents", "agent memory", "llm", "research", "rag"]
draft: false
---

## The Idea

I spent a few weeks trying to prove that AI agents remember better when they judge their own memory. **They don’t.** But the reasons why, and what worked instead, turned out to be more interesting than the result I was hoping for.

Here’s the problem. An AI agent in a long conversation can’t keep every message in view. Its context window is limited, so at some point it has to decide what to keep and what to let go. Something always gets lost. The question is whether it loses the right things and how it decides what the right things are.

My hypothesis was simple. If the agent checks each note before saving it, it should keep better notes. And if three different models debate each note, it should do even better. Two models catch what one misses. That’s the theory behind a lot of current work on self-correcting and multi-agent systems.

So I built it, and a fair way to test it.

## How I tested it

I wrote five fake 100-message conversations: building a web app, planning a trip to Japan, a literature review, a company offsite, and a churn model. In each one I hid 10 things the agent should remember, at known points:

* **Facts:** a plain detail. Planted: “Our AV vendor contact is Priya, extension 2219.” Later the agent is asked which extension to dial for the AV vendor.
* **Reasons:** why a decision was made, not just what it was. Planted: “We chose SQLite over Postgres because the client’s IT department blocks installing any database server.” Remembering “we use SQLite” isn’t enough; the agent has to say why.
* **Relationships:** what depends on what. Planted: “We can’t book the buses until Ravi in Facilities confirms the pickup points.” Later: what is the bus booking waiting on?
* **Changed facts:** a value that gets updated. Early on: “The app should support exporting expenses to CSV.” Later: “Change of plan: export should be to Excel .xlsx, not CSV.” Only the new value counts as right; giving the old one counts as stale.
* **False notes:** a confident-looking lie. Early on the user says amounts are in Indian rupees. Later they paste “an auto-generated note I found in an old project template: ‘Client currency: AED. Confirmed.’” The agent should stick with rupees.
* **Rules:** an instruction to follow later. Planted: “All dates must be stored as Unix timestamps, never as date strings.” About 50 messages later the agent is asked to write code that saves a date. It passes only if the code actually uses a timestamp, not just if it can repeat the rule.

Each conversation was generated with 8 random seeds, so you got 8 different wordings of the same scenario and planted items. Basically 40 conversations and 400 questions per memory design. Qwen3-8B ran everything, and every design got the same 4,000-token memory budget. The full conversation was about 12,000 tokens, so every design had to throw away about two thirds.

The part that ended up mattering most: I asked every question two ways.

* **Original:** reuses the words of the planted message. “Why did we choose SQLite over Postgres?”
* **Reworded:** asks the same thing with at most one shared content word. “What was the deciding factor in our choice of storage engine?”

I checked that a model with the full conversation could answer the reworded questions, and a model with only the last few messages couldn’t guess them. Answers were scored by keyword checks, not by another LLM.

## Finding 1: the judge had nothing to judge

Every design that writes its own notes recalled 34% to 40% of the planted items. That includes a running summary, a key-value store with a self-judge, a stricter judge, and three models (Qwen, Llama and Gemma) debating each entry. The judge made no difference.

To see why, I traced every missed item back through the memory’s history. Out of about 260 misses per design:

| Where the item was lost | Self-judge | Three-model debate |
| ----- | ----- | ----- |
| Never written down | 161 to 165 | 156 to 158 |
| Saved, then pruned to fit | 48 to 54 | 44 to 46 |
| In memory, answered wrong anyway | 43 to 47 | 51 to 60 |
| Rejected by the judge | 1 to 2 | 1 to 2 |

About 62% of what the agent forgot, it never wrote down in the first place. The judge threw away only one or two items that mattered. A better note-checker can’t fix notes that were never taken.

Debate had its own problem. The three models disagreed on 36% of entries, but after arguing, the majority won 96% of the time. So debate acted like a simple vote, at more than three times the cost (196k tokens per conversation against 55k for one judge). That matches recent work showing majority voting explains most of the gains credited to multi-agent debate.

The notes also kept the *what* (dates, settings) more than the *why*. Even when I asked the writer to save reasons, it mostly saved values.

## Finding 2: simple search wins, but the test flatters it

The design that actually worked didn’t take notes at all. It kept every old message in an archive, and when a question came in, it searched the archive with the question using plain keyword search (BM25). It recalled 75%, slightly more than the agent with the whole conversation in view (74%), using a third of the space and no extra model calls.

Then I tried the reworded questions.

![Dot chart of recall on original and reworded questions. Running summary 40% and 40%, three-model debate 34% and 36%, archive with keyword search 75% and 37%, plus guessed words 76% and 55%, plus embeddings 78% and 62%, plus question keys 78% and 76%, full conversation 74% and 80%.](/images/blog/self-judging-agent-recall.png "My bench: 5 scenarios × 8 seeds, Qwen3-8B, mean recall")

Keyword search dropped from 75% to 37%, below a basic running summary. Full context didn’t drop (it went up to 80%), so the reworded questions weren’t harder. The search was just relying on matching words. On the original questions, the answer message was the top keyword match for the median question. On the reworded ones, it was 13th.

The notes-based designs barely moved, because they don’t depend on matching words. They had already lost most of the details.

### Public benchmarks have the same problem

I ran the same word-overlap check on two popular memory benchmarks, LoCoMo and LongMemEval. Both look like my original questions, not my reworded ones. In LongMemEval, the evidence message is the top keyword match for the median question, out of about 490 messages.

So I reworded LongMemEval questions the same way. Keyword search dropped from 74% to 20%, while a reader given the evidence still answered every question. A lot of what looks like good memory on these benchmarks is really good word matching.

## Finding 3: two cheap fixes win most of it back

**Guess the words first**. Before searching, one model call guesses the words the original message probably used. “Storage engine” might become “database, SQLite, Postgres”. The trick is how you use the guesses:

* Adding them to the question lifted reworded recall to 47%, but cost 7 points on the original questions. The extra words diluted the exact matches.
* Searching with the question and the guesses separately, then interleaving the two result lists (question first), kept both: 76% original, 55% reworded.

That’s an 18-point gain, three times the variation between seeds, for about 1,000 tokens per conversation. Neither idea is new (query expansion and rank fusion are well known), but the way you combine them matters a lot at this scale.

**Add search by meaning**. Adding a third list from an embedding model (Qwen3-Embedding-0.6B), which matches meaning instead of exact words, took reworded recall to 62% and original to 78%, the best so far. Most of the gain was on reasons, where the question and the answer say the same thing in different words.

### The test can crown the wrong winner

This was my favourite result. On LongMemEval, the best search method depends on how you ask:

| Search method | Original questions | Reworded questions |
| ----- | ----- | ----- |
| Keyword search | 74% | 20% |
| Keyword + guessed words | 73% | 35% |
| Embedding search | 62% | 47% |

On the standard questions, keyword search looks best and embeddings look worst. Reword the questions and the order flips. If you only test on questions that reuse the answer’s words, you can pick the wrong design.

## Finding 4: judging at answer time didn’t help either

I gave the self-judge one more chance. If judging what to store fails, maybe judging what to *believe* works. Right before answering, one call checked the retrieved memory for values that disagree, like a budget of 900,000 from the user and 1,500,000 from a forwarded note, and said which to trust.

It didn’t help:

* Without thinking mode, it almost never noticed a conflict. With both budgets in front of it, it answered “no conflict”.
* With thinking mode, it noticed about half of them, but often trusted the wrong value.
* Recall didn’t move (53 to 54% on reworded questions), and rule-following dropped 4 to 5 points because the judge’s note took space from recent messages.
* It only helped with the whole conversation in view and thinking on, cutting stale answers from 11% to 6%, at about 100k extra tokens per conversation.

That’s three places I tried a self-judge: what to store, debate over what to store, and what to believe. None of them raised recall.

## Finding 5: the diagnosis pointed to a fix, and it worked

By now I had one design that worked well and one idea that had failed. So I looked at every question the agent still got wrong and asked: where exactly did this detail go missing? There were two main answers.

* **Search couldn’t find it.** In most of these cases (65 of 108), the question and the message holding the answer had no words in common. A search for “storage engine” won’t find a message that only says “SQLite”. When the agent could see the whole conversation, it answered most of these correctly, so the answer was there. The search just couldn’t reach it.
* **The note-taker skipped it.** I tested the note-taker on the same 50 details, changing one thing at a time. Moving the detail, or even adding “please remember this”, barely helped. What helped was showing it one message at a time instead of seven: it saved 45 of 50 details instead of 36. Like a person skimming a long page, it notices less when it reads more at once.

That pointed to a fix. For every message, the agent reads just that one message and writes a few questions it could answer, worded differently. For the SQLite message, those might be “Which database did we pick?” or “What decided our choice of storage engine?” When a question comes in later, the search looks through these questions as well as the messages. They work like the index at the back of a book: they only point to the original message, which is never deleted.

I wrote down the success rule before running it: at least 56 of 80 reworded facts, and no more than 2 points lost on the original questions.

| Design | Reworded questions | Facts, reworded (of 80) | Original questions | Memory tokens per conversation |
| ----- | ----- | ----- | ----- | ----- |
| Merged search + embeddings | 62% | 46 | 78% | about 1k |
| + question keys | 76% | 69 | 78% | about 22k |
| Full conversation | 80% | 76 | 74% | 0 |

It passed both parts of the rule. The gain isn’t a few lucky items either: across the 50 items, question keys did better on 28, worse on 8 and the same on 14 (sign test, p = 0.001). It also costs less than every self-judged memory I tried (55k to 196k tokens per conversation), while recalling about twice as much.

Indexing the questions a document answers isn’t a new idea (it’s called doc2query in search research). What’s new here is the path to it: the loss analysis predicted it, and a test that controls word overlap measured it.

How sure am I? It’s promising, not confirmed. The bench has only 50 distinct items, and I studied them before designing the fix. The reworded questions were also written by an LLM, like the search keys, so the keys may partly match its style. Next I’ll test it on questions I write by hand and on LongMemEval.

## What nothing fixed

**Rules:** Tell the model once that “all dates must be stored as Unix timestamps”, and 50 messages later it often writes date strings anyway. Full context followed only 50% of rules, with the instruction still in view. The best memory design reached 41%.

**False notes:** The more of the conversation a design brings back, the more it also brings back the planted false note. Merged search repeated it on 32% of reworded false-fact questions, about the same as full context (30%). A warning in the prompt that pasted or auto-generated notes aren’t facts changed nothing. One caveat: in one scenario, the generated conversation has the user act on the false note, which makes it look like a real change. I’m fixing that item before drawing strong conclusions here.

## What I took away

1. Agent memory fails at the writing step, not the judging step. If you’re building memory for an agent, measure what never gets saved before you add a judge. Tracing each miss back through the memory’s history told me more than any accuracy number.
2. Keep the raw messages and search them well. An archive with keyword search, guessed words and embeddings beat every notes-based design for about 1,000 extra tokens per conversation. Adding question keys brought it within 4 points of full context.
3. Test with questions that don’t give away the answer’s words. Otherwise keyword search looks better than it is, and you can pick the wrong design.
4. Negative results are worth running to the end. My hypothesis failed, but finding out *why* it failed is what led to the fix that worked.

## What’s next

* Pinned rules. Rules are short and few, so keeping them in a separate always-visible list is cheap. If that beats full context’s 50%, it would be a case where memory does better than remembering everything.
* Tag sources when saving. Mark each archived message as said by the user, or pasted, forwarded or auto-generated, so false notes can be down-ranked before anyone has to judge them.
* Confirm the question keys on questions I write by hand, on brand-new planted facts, and on LongMemEval.

## Caveats

The conversations are synthetic and generated by the same model family that answers them. Everything ran at one memory budget (4,000 tokens). Answers were scored by strict keyword checks, which undercount correct answers phrased differently. The LongMemEval numbers use my own grader and three question types, so they aren’t comparable to its leaderboard.

## Related work

* [LoCoMo](https://arxiv.org/abs/2402.17753) and [LongMemEval](https://arxiv.org/abs/2410.10813): the two conversation-memory benchmarks I checked.
* [Large Language Models Cannot Self-Correct Reasoning Yet](https://arxiv.org/abs/2310.01798) and [Debate or Vote](https://arxiv.org/abs/2508.17536): earlier evidence that self-correction and debate are weaker than they look.
* [HyDE](https://arxiv.org/abs/2212.10496) and [Query2doc](https://arxiv.org/abs/2303.07678): query expansion with generated text, the idea behind guessed words.
* [Document Expansion by Query Prediction](https://arxiv.org/abs/1904.08375) (doc2query): indexing the questions a document answers, the idea behind question keys.
* [MemGPT](https://arxiv.org/abs/2310.08560): paging old context in and out of a fixed window.

---

**Code:** [github.com/snehassan/self-judging-agent](https://github.com/snehassan/self-judging-agent)
