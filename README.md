# Chess Coach

A beginner-friendly browser chessboard with move explanations, legal move validation, move history, hints, and optional Stockfish cloud analysis.

## Run it
Open `index.html` in a modern browser while connected to the internet. The app loads chess.js from cdnjs and requests cached Stockfish analysis from the Lichess Cloud Eval API when available. If an exact position is not in the cloud cache or the service is unavailable, the learning coach still works and says so.

## Publish
The included GitHub Actions workflow publishes the site to GitHub Pages whenever changes are pushed to `main`. In the repository's **Settings → Pages**, select **GitHub Actions** as the build and deployment source if it is not already selected.

## Notes
- Play both colours by making moves for whichever side is to move.
- Use Undo to take back a full move.
- Pawn promotion offers queen, rook, bishop, or knight.
- This is a learning aid, not a replacement for studying full engine lines.
