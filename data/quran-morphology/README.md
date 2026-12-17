# Qur'ān word morphology (grammar) data

Used by the Mus'haf Reader's **Naḥw** tab (tap an āyah number) to show each word's part of speech,
case/mood, verb form, root and lemma.

- **Source:** [Quranic Arabic Corpus](https://corpus.quran.com) morphology v0.4 (University of Leeds),
  in the Arabic-script, corrected fork [mustafa0x/quran-morphology](https://github.com/mustafa0x/quran-morphology).
- **Licence:** the Quranic Arabic Corpus is released under the GNU General Public License; credit goes to the
  corpus authors. The data here is the same content split into one JSON file per sūrah for fast loading.
- **Format:** `{ "<āyah>": [ <word>, … ] }` where each word is a list of segments `["<text>", "<POS>|<tags>"]`
  (POS: N noun, V verb, P particle; tags as in the corpus, e.g. `ROOT:رحم|LEM:رَحِيم|MS|GEN|ADJ`).
