#!/usr/bin/env python3
"""Print the sections of a federal act or regulation that a citation names, from Justice Canada's XML.

  python3 scripts/law_section.py C-8 19 "48(4)" "schedule 1"       the CPP Act
  python3 scripts/law_section.py I-3.3 "118(10)"                   the Income Tax Act
  python3 scripts/law_section.py C.R.C.,_c._945 "7308(4)"          the Income Tax Regulations

The first argument is the law's name in its Justice Laws address. A part of a section, such as 19(d), comes with the
opening words of the section it's in. Each part has a line of its own, so a long section, such as the Income Tax Act's
definitions in s.248(1), can go through grep.
"""
import re
import signal
import sys
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    law_name, *citations = sys.argv[1:]
    # Piping into head ends the script quietly.
    signal.signal(signal.SIGPIPE, signal.SIG_DFL)
    try:
        with urllib.request.urlopen(xml_url(law_name)) as response:
            law = ET.parse(response).getroot()
        for citation in citations:
            print(cited_text(law, citation), end="\n\n")
    except urllib.error.HTTPError as refusal:
        sys.exit(f"{refusal.url}: {refusal}")
    except LookupError as missing:
        sys.exit(f"{law_name} has {missing.args[0]}")


def xml_url(law_name):
    folder = "regulations" if law_name.startswith(("C.R.C.", "SOR-", "SI-")) else "acts"
    return f"{LAWS_XML_URL}/{folder}/{law_name}.xml"


def cited_text(law, citation):
    # Only the law's own sections and schedules are direct children. The XML also holds sections of the acts that
    # amended it, and temporary versions of its own.
    if citation.lower().startswith("schedule"):
        parts = []
        cited = next((schedule for schedule in law.findall("Schedule")
                      if schedule.findtext("ScheduleFormHeading/Label", "").lower() == citation.lower()), None)
    else:
        section, *parts = re.findall(r"^[^(]+|\([^)]+\)", citation)
        cited = child_labelled(law.find("Body"), section)
    opening_lines = []
    for part in parts:
        if cited is not None:
            opening_lines.append("  " * len(opening_lines) + text_of(cited).split("\n")[0])
            cited = child_labelled(cited, part)
    if cited is None:
        raise LookupError(f"no {citation}")
    return "\n".join([*opening_lines, text_of(cited, depth=len(opening_lines))])


def child_labelled(element, label):
    return next((child for child in element if child.findtext("Label") == label), None)


def text_of(element, depth=0):
    lines = "".join(marked_text(element, depth)).split("\n")
    return "\n".join("  " * max(line.count("\t"), depth) + " ".join(line.split()) for line in lines if line.strip())


def marked_text(element, depth):
    """The element's text in pieces. A part that gets its own line starts with a line break and a tab for each level."""
    if element.tag == "HistoricalNote":
        return
    if element.tag == "row":
        # A blank cell stays, so each figure keeps its column.
        yield " | ".join(" ".join(text_of(cell).split()) for cell in element)
        return
    yield in_one_line(element.text)
    for child in element:
        own_line = child.tag in OWN_LINE_TAGS
        if own_line:
            yield "\n" + "\t" * (depth + 1)
        yield from marked_text(child, depth + own_line)
        if child.tag in TAGS_WITH_NO_SPACE_AFTER:
            yield " "
        yield in_one_line(child.tail)


def in_one_line(text):
    return re.sub(r"\s+", " ", text or "")


LAWS_XML_URL = "https://raw.githubusercontent.com/justicecanada/laws-lois-xml/main/eng"
OWN_LINE_TAGS = {"Subsection", "Paragraph", "Subparagraph", "Clause", "Subclause", "Subsubclause", "Definition",
                 "FormulaGroup", "FormulaDefinition", "FormulaParagraph", "ContinuedSectionSubsection",
                 "ContinuedParagraph", "ContinuedSubparagraph", "ContinuedClause", "ContinuedSubclause",
                 "ContinuedDefinition", "ContinuedFormulaParagraph", "Provision", "Heading", "TableGroup", "row"}
# The XML runs these into the text after them.
TAGS_WITH_NO_SPACE_AFTER = {"Label", "MarginalNote", "Formula", "FormulaTerm", "OriginatingRef"}


if __name__ == "__main__":
    main()
