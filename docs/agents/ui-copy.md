# UI copy

How the planner's on-screen text reads: headings, labels, help text, buttons, status lines and refusal messages. Draft copy this way, so review is about substance, and review checks every string a change adds or edits against it.

## Humanizer

The standards review calls the Skill tool with `humanizer` on every string a change adds or edits, wording copied from the spec included, and reports each rewrite as a finding. The skill makes the text read naturally. This file holds what the skill can't know about the planner, and wins where the two disagree. The skill lets a rewrite add facts, but every figure and claim on screen comes from the spec or a cited source.

## Voice

Text on screen never says "we", "us" or "our": "when each person can stop working". Headings say "the household".

The product's name is "Are We There Yet?", question mark included. It's a title only, as on the browser tab and the start screen. In a sentence the planner calls itself "the planner", or the sentence has no subject.

## Help text

Help text says what the field needs, and nothing the screen can do without. Leave out what the planner doesn't model ("The home's value isn't asked") and asides that need context to make sense.

Use the terms on the household's own documents, such as "available RRSP contribution room", "book value" and "Annual gross pay". Link the CRA or Service Canada page a figure comes from.

Rewrite two machine-written habits the skill doesn't list: a colon joining an explanation to a statement ("The price isn't asked: …"), and a trailing ", and X happens" clause.

## Sources

A default's source is a citation, not help text, so neither the skill nor the Help text rules shorten it. It gives the reasoning that turns the source into the default, with its page numbers and arithmetic. It names each document the reasoning rests on by publisher, title and year, with a link. Nothing is cut to make a source shorter.

## Labels

A label is as short as it can be: "Passphrase", not "Household passphrase".

## Status

Say "updated" for when balances were entered, never "as of". Status facts go one per line, as "Label: value".

## Buttons

A button names what really happens: "Set passphrase", not "Lock and make the link". "Cancel" sits beside the primary button, and only while there's something to cancel.
