import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import qrcode from "qrcode-generator";
import { useState } from "react";

/**
 * The "Show QR code" button, then the plan link's QR code in its place. A link too long for a QR code gets a message
 * instead. A `key` of the link brings the button back for a new link, so showing that link's QR code counts as a share too.
 */
export function PlanLinkQrCode({
  planLink,
  onShow,
}: {
  planLink: string;
  onShow: () => void;
}) {
  const [isQrCodeShown, setIsQrCodeShown] = useState(false);
  if (planLink.length > longestQrCodeLinkLength)
    return (
      <Typography variant="body2">
        This link is too long for a QR code. It has{" "}
        {wholeNumber.format(planLink.length)} characters, and a QR code holds
        about {wholeNumber.format(longestQrCodeLinkLength)}. Copy the link and
        send it by chat instead. To make it shorter, delete saved scenarios the
        household no longer needs.
      </Typography>
    );
  if (isQrCodeShown) return <QrCode link={planLink} />;
  return (
    <Button
      variant="outlined"
      onClick={() => {
        setIsQrCodeShown(true);
        onShow();
      }}
    >
      Show QR code
    </Button>
  );
}

/** The link's QR code, which takes the focus, since the button that had it is gone. */
function QrCode({ link }: { link: string }) {
  // 0 picks the smallest QR code that holds the link. "L" is the lowest error correction, which leaves the most room.
  const qrCode = qrcode(0, "L");
  qrCode.addData(link);
  qrCode.make();
  const squaresPerSide = qrCode.getModuleCount();
  const squareIndexes = Array.from({ length: squaresPerSide }, (_, i) => i);
  // Each square is 1 wide.
  const darkSquaresPath = squareIndexes
    .flatMap((row) =>
      squareIndexes
        .filter((column) => qrCode.isDark(row, column))
        .map((column) => `M${String(column)} ${String(row)}h1v1h-1z`),
    )
    .join("");
  return (
    <Box
      component="svg"
      role="img"
      aria-label="QR code of the plan link"
      ref={focusAndScrollTo}
      tabIndex={-1}
      viewBox={[
        -lightBorderWidth,
        -lightBorderWidth,
        squaresPerSide + 2 * lightBorderWidth,
        squaresPerSide + 2 * lightBorderWidth,
      ].join(" ")}
      sx={{
        // White in the dark scheme too, since some cameras can't read a light code on a dark background.
        bgcolor: "common.white",
        // Lower than the bottom sheet, which is up to 75vh high, so a camera sees the whole code at once.
        maxHeight: "70vh",
        // The QR code isn't a control, so it needs no focus ring.
        outline: "none",
      }}
    >
      <path d={darkSquaresPath} fill="black" />
    </Box>
  );
}

const focusAndScrollTo = (element: SVGSVGElement | null) => {
  element?.focus();
  // Firefox leaves part of a focused element out of view.
  element?.scrollIntoView({ block: "nearest" });
};

// The longest link an Android phone's camera was tested with. No QR code holds a link of more than 2,953 characters.
const longestQrCodeLinkLength = 2_900;

// The QR code standard, ISO/IEC 18004, asks for a light border 4 squares wide.
const lightBorderWidth = 4;

const wholeNumber = new Intl.NumberFormat("en-CA");
