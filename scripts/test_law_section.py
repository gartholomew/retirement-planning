"""Tests for law_section.py, on a made-up act marked up as Justice Canada's XML is."""
import unittest
import xml.etree.ElementTree as ET

from law_section import cited_text, xml_url

ACT = ET.fromstring("""<Statute><Body>
<Section><MarginalNote>Exemption</MarginalNote><Label>19</Label><Text>It is <DefinedTermEn>the amount</DefinedTermEn>, except</Text>
  <Paragraph><Label>(a)</Label><Text>for a year in which they</Text>
    <Subparagraph><Label>(i)</Label><Text>reach 18, or</Text></Subparagraph>
    <Subparagraph><Label>(ii)</Label><Text>die,</Text></Subparagraph>
    <ContinuedParagraph><Text>half of it; and</Text></ContinuedParagraph></Paragraph>
  <Paragraph><Label>(b)</Label><Text>for 1997, none.</Text></Paragraph>
  <HistoricalNote>1997, c. 40</HistoricalNote></Section>
<Section><Label>20</Label><Text>The amount is</Text>
  <FormulaGroup><Formula><FormulaText>A × B</FormulaText></Formula><FormulaConnector>where</FormulaConnector>
    <FormulaDefinition><FormulaTerm>A</FormulaTerm><Text>is one.</Text></FormulaDefinition></FormulaGroup></Section>
<Section><Label>21</Label><Text>The rate is</Text>
  <Provision><Text>5% for 1991,</Text></Provision><Provision><Text>10% for 1992.</Text></Provision></Section>
<ReadAsText><Section><Label>22</Label><Text>A temporary version.</Text></Section></ReadAsText>
</Body>
<Schedule><ScheduleFormHeading><Label>SCHEDULE 1</Label><OriginatingRef>(Section 19)</OriginatingRef>
  <TitleText>Rates</TitleText></ScheduleFormHeading><TableGroup><table>
  <row><entry>Year</entry><entry>Low</entry><entry>High</entry></row>
  <row><entry>2027</entry><entry/><entry><Provision><Text>4.75</Text></Provision></entry></row></table></TableGroup></Schedule>
<Schedule><Section><Label>23</Label><Text>A section of an amending act.</Text></Section>
  <Schedule><ScheduleFormHeading><Label>SCHEDULE 2</Label></ScheduleFormHeading></Schedule></Schedule>
</Statute>""")


class CitedTextTest(unittest.TestCase):
    def test_each_part_of_a_section_has_its_own_line(self):
        self.assertEqual(cited_text(ACT, "19").split("\n"), [
            "Exemption 19 It is the amount, except",
            "  (a) for a year in which they",
            "    (i) reach 18, or",
            "    (ii) die,",
            "    half of it; and",
            "  (b) for 1997, none.",
        ])

    def test_a_part_comes_with_the_opening_words_of_what_it_is_in(self):
        self.assertEqual(cited_text(ACT, "19(a)(ii)").split("\n"), [
            "Exemption 19 It is the amount, except",
            "  (a) for a year in which they",
            "    (ii) die,",
        ])

    def test_a_formula_and_its_terms_have_their_own_lines(self):
        self.assertEqual(cited_text(ACT, "20"), "20 The amount is\n  A × B where\n    A is one.")

    def test_each_provision_has_its_own_line(self):
        self.assertEqual(cited_text(ACT, "21"), "21 The rate is\n  5% for 1991,\n  10% for 1992.")

    def test_a_blank_cell_keeps_its_column(self):
        self.assertEqual(cited_text(ACT, "schedule 1").split("\n"), [
            "SCHEDULE 1 (Section 19) Rates",
            "    Year | Low | High",
            "    2027 | | 4.75",
        ])

    def test_text_that_is_not_the_laws_own_is_refused(self):
        for citation in ["22", "23", "schedule 2"]:
            with self.subTest(citation), self.assertRaises(LookupError):
                cited_text(ACT, citation)

    def test_a_citation_the_law_does_not_have_is_refused(self):
        for citation in ["99", "19(c)", "19(a)(iii)", "19(c)(i)", "schedule 9"]:
            with self.subTest(citation), self.assertRaises(LookupError):
                cited_text(ACT, citation)


class XmlUrlTest(unittest.TestCase):
    def test_acts_and_regulations_are_in_their_own_folders(self):
        self.assertTrue(xml_url("C-8").endswith("/eng/acts/C-8.xml"))
        self.assertTrue(xml_url("C.R.C.,_c._385").endswith("/eng/regulations/C.R.C.,_c._385.xml"))
        self.assertTrue(xml_url("SOR-96-332").endswith("/eng/regulations/SOR-96-332.xml"))


if __name__ == "__main__":
    unittest.main()
