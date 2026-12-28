THE ENGINE FOLDER
=================
Think of the app as a car. The AI model and its data are the engine.
Put a new engine in this folder and the app uses it. No restart is needed.

Put these files here (or one folder that contains them):

  checkpoint.pth   the trained model                              (needed)
  engine.json      its name and settings                          (needed for correct results)
  meta.json        the size of the dataset                        (these three belong together;
  X.dat            the cleaned one-second EEG clips                without them the app keeps
  y.dat            who each clip belongs to, healthy or not        showing the APAVA people)

The app checks the files first. If something is missing or wrong, it says so on the
"AI Engine" page and keeps using the built-in engine.

To go back to the built-in engine, move the files out of this folder.

To make these files from your own recordings, run train_engine.py.
The "AI Engine" page in the app shows how, step by step.
