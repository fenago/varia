# VARIA explained by Dr. Ernesto Lee (video transcript)

Source: Dr. Lee's 7½-minute explainer video, embedded on the VARIA Home page (Mux playback ID `zOyjYavuK0154QVG0101TM438dAvu02GyRGOMBi8MvNi6sw`). Machine transcript (Whisper), lightly corrected for names (VARIA, Axim). Captured 2026-12-01.

These are Dr. Lee's own words. Use them for his voice, his framing of VARIA, and the plain-language explanation he gives to a general audience.

## Key framing in his words

- "Everybody assumes that AI can write a different fair version of a test for every student, but nobody had actually checked. So I checked, and then I built the answer into a working platform called VARIA."
- "An employer brings a real problem, every student gets their own version of that problem, and math proves every version is fair."
- VARIA is "my research put to work for the Axim Collaborative cohort."
- The driving-test analogy: "Every driver gets a different route through town. But the examiner holds the same checklist … Different streets, same skills, same checklist, same difficulty."
- The four checks: "Do the versions look alike? Do they measure the same skill? Does one rubric fit them all? And are they equally hard to read?"
- The bank set that went to students: difference about 95, same skill about 98, reading level about 63, overall integrity score near 88 out of 100.
- "Isn't this just AI grading AI? Not quite. The judge only checks versions before release, an instructor grades the work, and the employer validates the rubric one time. And to be honest, the rubric track is still estimated, it's not measured. That's the next study, a blinded human panel in a classroom trial."
- "Fairness was never sameness. It's the same standard on different ground."
- Call to action: "Pick one problem your team is stuck on and write down the one skill it really tests. That's a blueprint. Bring it to varia.cloud over at Miami Dade College."

## Full transcript

**[00:00]** Everybody assumes that AI can write a different fair version of a test for every student,
**[00:09]** but nobody had actually checked. So I checked, and then I built the answer into a working platform
**[00:15]** called VARIA. An employer brings a real problem, every student gets their own version of that
**[00:21]** problem, and math proves every version is fair. I'm Dr. Ernesto Lee, a professor at Miami Dade
**[00:29]** college and an AI researcher and VARIA is my research put to work for the Axim Collaborative
**[00:35]** cohort. Now three questions. What is VARIA? How can 30 different assignments still be fair? How do you
**[00:42]** prove that with a number? By the end you'll be able to explain how one employer problem becomes a fair
**[00:48]** assignment for every single student and read the one score that proves it. You give a whole class
**[00:56]** the same assignment. Today, one student can paste that into a chatbot and another can copy that
**[01:02]** answer. Now, our usual fix is going to be surveillance. And even that still doesn't tell
**[01:08]** an employer what anybody can do. We think that there's a better fix. Give every student a
**[01:14]** different version of the same task. Then copying is useless and nobody needs to be watched.
**[01:21]** But can AI really write 30 versions that are different on the outside and identical on the inside?
**[01:29]** That inside part has a name in research.
**[01:33]** It's called construct equivalence.
**[01:36]** Every version tests the same underlying skill.
**[01:40]** And you can compare this to a driving test.
**[01:42]** Every driver gets a different route through town.
**[01:45]** But the examiner holds the same checklist.
**[01:48]** Merge, park, stop at the sign and no route is allowed to be all empty highway Different streets, same skills, same checklist, same difficulty.
**[02:00]** Now here's how it works using the bank case that lives in the platform.
**[02:04]** First let's say the employer in this case is a bank and the bank brings a real problem
**[02:10]** to a student at the college.
**[02:13]** Let's say its loan default model is declining more applicants in two of its regions and
**[02:19]** the risk officer wants that audited.
**[02:23]** That's a real problem.
**[02:25]** And there are skills that we teach at the college that address that real problem.
**[02:29]** So that becomes a blueprint.
**[02:31]** The skill being tested.
**[02:33]** One rubric and a model answer.
**[02:35]** Second, a frontier AI model writes a version for each student.
**[02:40]** One student audits a hospital's readmission scoring tool.
**[02:43]** Another audits an insurance fraud detector.
**[02:46]** Different industry, same audit skill underneath.
**[02:49]** But just asking AI to rewrite it 30 times isn't enough, because sometimes you're going
**[02:54]** to get paraphrases so students can still share the answers.
**[02:58]** Other times the AI drifts and the version quietly tests a different skill, or it becomes
**[03:03]** much harder to read.
**[03:05]** So third, before any student sees a version, VARIA runs four checks.
**[03:12]** Do the versions look alike?
**[03:14]** Do they measure the same skill?
**[03:18]** Does one rubric fit them all?
**[03:20]** And are they equally hard to read?
**[03:23]** Back to our driving test.
**[03:25]** Different streets, same checklist.
**[03:28]** Fourth, the set is released.
**[03:30]** The work is graded on that one rubric, and the grade becomes a signed record.
**[03:35]** The student owns it, and an employer can verify it in seconds.
**[03:40]** One real problem a version per student, four checks, and a record anyone can verify. Now the small piece of math that makes it trustworthy. Each check becomes a score from zero to one, where higher is better.
**[03:55]** For look different, we measure how much wording the versions share and subtract that from
**[04:01]** one.
**[04:02]** We do it twice, once for single words and once for four-word phrases.
**[04:07]** For same skill, a separate AI judge scores whether each version still tests the rubric
**[04:12]** skill.
**[04:13]** For equally hard, we measure how far reading levels spread across the set and we penalize
**[04:19]** the spread.
**[04:20]** We average the four and you get the integrity score J.
**[04:26]** Here's the bank set that actually went out to students.
**[04:29]** Difference scored about 95.
**[04:32]** Same skill about 98.
**[04:34]** Reading level about 63.
**[04:36]** together, the set lands near 88 out of 100. So can AI really do this? I tested three frontier
**[04:45]** models from Anthropic, OpenAI, and Google with four ways of prompting on three real tasks.
**[04:52]** So that's 600 versions in all. The frontier models all landed between about 81 and 88.
**[04:59]** Two small models collapse to about 50.
**[05:02]** The capability is real, but only with the right model and the right prompt.
**[05:08]** But wait, isn't this just AI grading AI?
**[05:12]** Not quite.
**[05:13]** The judge only checks versions before release, an instructor grades the work,
**[05:18]** and the employer validates the rubric one time.
**[05:22]** And to be honest, the rubric track is still estimated, it's not measured.
**[05:28]** That's the next study, a blinded human panel in a classroom trial.
**[05:33]** Now let's step back. Those four checks don't care what the problem is A bank model audit a hotel marketing puzzle a health plan message backlog any of them can become a fair version for every
**[05:48]** student. And the integrity comes from the variation itself, not from watching anyone else.
**[05:55]** And that might be the most useful thing AI can do in the classroom, not write the answers. Write
**[06:01]** the questions fairly for everyone. Here's what I think great teachers have always known. We treat
**[06:08]** fairness like sameness. Same test, same seat, same clock, but look closer. A pilot in a simulator
**[06:16]** gets a different engine failure on every check ride. Judged against the same standard. A medical
**[06:22]** resident is evaluated on whatever patients arrived that night against the same competencies.
**[06:28]** Nobody calls that unfair. They call that real. Fairness was never sameness. It's the same standard on different ground.
**[06:39]** So the next time someone says the only fair test is the identical one, ask what's really being measured.
**[06:46]** So what is VARIA? A way to turn one employer's problem into a version for every single student across all disciplines.
**[06:56]** How can different assignments be fair? Same skill, one rubric, equal difficulty, check before release.
**[07:04]** And how do we prove it? Four checks averaged into one integrity score.
**[07:10]** Now it's your turn. Pick one problem your team is stuck on and write down the one skill it really tests.
**[07:16]** That's a blueprint. Bring it to varia.cloud over at Miami Dade College and let a whole cohort work on it.
