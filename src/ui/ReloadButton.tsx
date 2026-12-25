import Button from "@mui/material/Button";

/** An alert's `action` button, in the alert's own colour. */
export function ReloadButton() {
  return (
    <Button
      color="inherit"
      onClick={() => {
        location.reload();
      }}
    >
      Reload
    </Button>
  );
}
