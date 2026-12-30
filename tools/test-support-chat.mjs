#!/usr/bin/env node
/**
 * The question box: node tools/test-support-chat.mjs
 *
 * Checks that real questions reach the right answer, that off-topic ones get an
 * honest "I don't have an answer", and that every price it states is in
 * partials/prices.json. No network, no key, no cost.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import site from "../api/_lib/support-chat/topics.mjs";
import { checkSite } from "../api/_lib/support-chat/checks.mjs";

// How visitors might put it, spelling and all. When the box gets one wrong, add it here and fix topics.mjs.
const QUESTIONS = [
  ["how much does it cost", "price"],
  ["is it a monthly fee", "price"],
  ["im 72, is this for me", "beginner"],
  ["my daughter is 13, is there something for her", "kids"],
  ["how much for two children", "kidsprice"],
  ["do i get a certificate at the end", "certificate"],
  ["is the certificate recognised by employers", "certificate"],
  ["can i get my money back if i dont like it", "refund"],
  ["does it cover chatgpt", "tools"],
  ["whats in the course", "learn"],
  ["how many hours is it", "time"],
  ["do i have lifetime access", "access"],
  ["what is flight planning", "ratings"],
  ["how much are all four ratings", "ratingsprice"],
  ["can you run a workshop at our library", "groups"],
  ["discount for pensioners", "discount"],
  ["i cant log in to my course", "login"],
  ["i paid but didnt get access", "login"],
  ["is the book available on amazon", "book"],
  ["is there a phone number", "contact"],
  ["who runs this", "who"],
  ["is it safe for kids", "kidssafe"],
  ["is there a free sample", "free"],
  ["do you have any free worksheets to print", "resources"],
  ["im a nurse, will it help me", "work"],
  ["does the 19 dollar course include the ratings", "separate"],
  ["can i buy it as a gift for my dad", "gift"],
  ["how do i sign up", "enrol"],
  ["are you a real person", "bot"],
  ["will AI steal my information", "privacy"],
  ["is it a one off payment", "price"],
  ["how old do kids have to be", "kids"],
  ["price of the junior course", "kidsprice"],
  ["what do i need to start", "enrol"],
  ["how do i renew after 12 months", "access"],
  ["is my card info safe", "privacy"],
  ["does it work for someone over 70", "beginner"],
  ["who is the teacher", "who"],
  ["i didnt get my login email", "login"],
  ["what is autopilot about", "ratings"],
  ["do you do classes in person", "groups"],
  ["when does the course start", "enrol"],
  ["is the first module free", "free"],
  ["how much for a school class", "groups"],
  ["do i need to buy chatgpt plus", "tools"],
  ["where do i download the workbook", "resources"],
  ["cancel and refund please", "refund"],
  ["do you have anything for teenagers", "kids"],
  ["can i pay monthly", "price"],
  ["money back guarantee", "refund"],
  ["i lost my password", "login"],
  ["is there a course for teachers", "work"],
  ["do you cover copilot", "tools"],
  ["how much is a group session", "groups"],
  ["when is the new book coming", "book"],
  ["i already use chatgpt every day", "ratings"],
  ["does it expire", "access"],
  ["where are you located", "who"],
  ["cost of the ai course", "price"],
  ["i know nothing about ai", "beginner"],
  ["how do i get my certificate", "certificate"],
  ["does the course cover scams", "learn"],
  ["can our council book a session", "groups"],
  ["how long do ratings last", "ratingsprice"],
  ["can i use the free version of chatgpt", "tools"],
  ["i want to buy it for my whole team", "groups"],
  ["is my child's name kept private", "kidssafe"],
  ["what does the junior course teach", "kids"],
  ["is there a book", "book"],
  ["i need an invoice", "groups"],
];

await checkSite(site, QUESTIONS, ["Do you teach Python?", "Can I fly a plane after this?", "Do you sell flight simulators?"]);

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const prices = JSON.parse(read("partials/prices.json"));
const is = { price: [prices.course.self_paced], discount: [prices.course.self_paced], kidsprice: [prices.course.self_paced, prices.kids.both_tracks], ratingsprice: [prices.ratings.single, prices.ratings.all_four] };
for (const t of site.topics) {
  const stated = [...t.answer.matchAll(/\$(\d+)/g)].map((m) => Number(m[1]));
  assert.deepEqual(stated, (is[t.id] || []).map(Number), `${t.id}: its prices are not the ones in partials/prices.json`);
  // Every page it points to is there.
  for (const href of [t.link.href, ...[...t.answer.matchAll(/(?<![\w/])(\/[a-z][\w/-]*)/g)].map((m) => m[1])]) {
    const [path, anchor] = href.split("?")[0].split("#");
    const file = `${path.slice(1)}index.html`;
    assert.ok(fs.existsSync(new URL(`../${file}`, import.meta.url)), `${t.id}: ${href} is not a page`);
    if (anchor) assert.ok(read(file).includes(`id="${anchor}"`), `${t.id}: ${file} has no #${anchor}`);
  }
}
if (JSON.parse(read("partials/book.json")).status !== "coming-soon") assert.fail("the book is out: update the book answer in topics.mjs");

// The first message and buttons are drawn by the page before it asks the server anything.
const shown = read("assets/support-chat/site.js");
for (const words of [site.greeting, site.email, ...site.starters]) assert.ok(shown.includes(words), `assets/support-chat/site.js does not say "${words}"`);
assert.ok(read("partials/site-footer.html").includes("/assets/support-chat/site.js"), "the footer no longer loads the question box");
console.log(`question box: ${QUESTIONS.length} questions, ${site.topics.length} answers and every price agree with the site`);
