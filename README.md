# General Learning Notebook v1

A standalone, local-first learning app for building a syllabus from nested Items, reading lessons and notes, attaching source files, and practising with quizzes, flashcards, and open-ended exercises.

This project was built as a separate app using the Chess Notebook v13 interface and behavior as its reference. It does not edit or connect to the Chess Notebook project and uses its own IndexedDB database (`general-learning-notebook-local`). It is single-user for now; profiles and Chess integration are not included.

## Start on Windows

1. Install Node.js 20.19+ or 22.12+ if it is not already installed.
2. Extract the ZIP file to a normal folder.
3. Double-click `START_GENERAL_LEARNING_APP.bat`.
4. The app opens at [http://localhost:5175](http://localhost:5175). Leave the server window open while using it.

The first start installs project dependencies. After that, the batch file starts the local app and opens the browser. To stop it, close the server window.

## Start from a terminal

From this folder, run:

```text
npm install
npm run dev
```

Then open [http://localhost:5175](http://localhost:5175).

To create a production build, run `npm run build`. The generated files are placed in `dist/`.

## Learning structure

- **Challenge**: a learning program, such as English Grammar.
- **Item**: a nested syllabus container for units, chapters, and topics. Items can contain more Items and any of the following leaf elements.
- **Lesson**: formatted teaching content with headings, lists, links, and embedded images.
- **Note**: a concise formatted reference.
- **Quiz**: multiple choice, true/false, and typed short-answer questions with feedback and saved results.
- **Flashcards**: prompt/answer cards with Again, Hard, and Got it self-ratings.
- **Exercise**: an open-ended task with optional response space, reference answer, and self-review.
- **Material**: a local source file that can be read in-app where supported and downloaded in its original form.

Completion is a separate manual progress signal. Finishing a Quiz or Flashcards review marks that element complete; Exercises are marked complete only when the learner says so. Results remain in practice history. Previous/Next navigation stays inside the current container and skips Item containers.

## Importing content

Open **Import** at the Challenge or Item level, download the template for the element type, fill it out, select the workbook, review the preview, and commit the import. The template includes a Read Me sheet.

- Leave **Parent Path** blank to import into the currently open Challenge or Item.
- Otherwise enter the Item path from the Challenge root, using `>` between titles, such as `Parts of Speech > Noun`.
- Item imports support nested Items in one workbook. Parent rows must be present in the workbook or already exist in the Challenge.
- Quiz rows group by Quiz Title and Parent Path. Flashcard rows group by Deck Title and Parent Path.
- For Material imports, select the source files too. The `File Name` column must exactly match each selected filename. Rename duplicate filenames before importing.
- Content imported into Lessons and Notes is plain text converted into paragraphs. Use the editor to add formatting or images afterward.

Imports preview and validate the rows before saving. Existing records are not overwritten.

## Files and backups

Challenges, content, results, and attachments are stored in this browser on this device. There is no account or cloud sync. The same browser and local address are needed to see the same data; changing browser or port creates a separate local workspace.

Settings contains backup and reset actions. A downloadable JSON backup includes the full library and attached files. Restoring validates the records and creates a safety download of the current library before replacing it. Optional automatic backups use a folder chosen in a supported browser and keep the five newest files.

Material limits and previews:

- Material uploads are limited to 25 MB per file. Lesson and Note images are limited to 5 MB each.
- TXT, PDF, and XLSX/XLS have in-app previews. DOCX gets a basic text preview; page layout, images, and advanced Word formatting are not reproduced. Download the original for full fidelity.
- Spreadsheet previews are read-only and show up to 100 rows per sheet. Macros are not run.

## Project layout

```text
src/
  core/       IndexedDB, backups, import templates, shared utilities
  general/    General learning file preview helpers
  ui/         App screens, forms, and shared dialog/toast behavior
  main.js
  styles.css
index.html
```

