/** Everything that the scripts print. */
export const messages = {
  notInstalled: (tool) => `${tool} is not installed. Run: npm install`,
  outOfDate: (file, command) => `${file} is out of date. Run: ${command}`,
  undescribedHelpers: (helpers) =>
    `These shared helpers need a description in /** ... */ with a line "@words" and 2 to 5 search words: ${helpers.join(', ')}`,
  unknownLibraryHelpers: (library, names) =>
    `${library} has no ${names.join(', ')}. Correct it in scripts/lib/library-helpers.json.`,
};
