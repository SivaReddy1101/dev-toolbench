/**
 * Special characters people copy and paste: bullets, dots, ticks, arrows, dashes, quotes, spaces,
 * currency, maths, fractions, Greek, legal marks, shapes, box drawing and keyboard keys.
 * Each line: character, then its everyday name. Names use plain words so search works.
 */
export interface SymbolGroup {
  id: string;
  title: string;
  symbols: { ch: string; name: string }[];
}

const RAW: [string, string, string][] = [
  ['bullets', 'Bullets & dots', `
•|Bullet
◦|White bullet (hollow)
▪|Small black square bullet
▫|Small white square bullet
‣|Triangular bullet
⁃|Hyphen bullet
⁌|Black leftwards bullet
⁍|Black rightwards bullet
∙|Bullet operator
·|Middle dot (interpunct)
⋅|Dot operator
●|Black circle (large dot)
○|White circle
◉|Fisheye
◎|Bullseye
⦿|Circled bullet
⚫|Medium black circle
⚪|Medium white circle
■|Black square
□|White square
◆|Black diamond
◇|White diamond
❖|Black diamond minus white X
➢|Arrowhead bullet
➤|Black arrowhead
►|Black right-pointing pointer
▸|Small right-pointing triangle
▹|Small white right-pointing triangle
❯|Heavy right angle bracket
✦|Black four-pointed star
✧|White four-pointed star
★|Black star
☆|White star
❥|Rotated heart bullet
…|Ellipsis (three dots)
⋯|Midline ellipsis
⋮|Vertical ellipsis
⁘|Four dot punctuation
⁙|Five dot punctuation
∴|Therefore
∵|Because
`],
  ['checks', 'Check marks & crosses', `
✓|Check mark
✔|Heavy check mark
✅|Check mark button (emoji)
☑|Ballot box with check
☐|Ballot box (empty checkbox)
☒|Ballot box with X
✗|Ballot X
✘|Heavy ballot X
✕|Multiplication X
✖|Heavy multiplication X
❌|Cross mark (emoji)
⨯|Vector cross product
🗸|Light check mark
`],
  ['arrows', 'Arrows', `
→|Right arrow
←|Left arrow
↑|Up arrow
↓|Down arrow
↔|Left-right arrow
↕|Up-down arrow
⇒|Double right arrow (implies)
⇐|Double left arrow
⇔|Double left-right arrow (if and only if)
⇧|Upwards white arrow (Shift)
↗|North-east arrow
↘|South-east arrow
↙|South-west arrow
↖|North-west arrow
⟶|Long right arrow
⟵|Long left arrow
➔|Heavy wide right arrow
➜|Heavy round right arrow
➡|Black right arrow
⬅|Black left arrow
⬆|Black up arrow
⬇|Black down arrow
↩|Left arrow with hook (return)
↪|Right arrow with hook
↻|Clockwise open circle arrow (refresh)
↺|Anticlockwise open circle arrow (undo)
⤴|Arrow pointing up then right
⤵|Arrow pointing right then down
▲|Black up triangle
▼|Black down triangle
◀|Black left triangle
▶|Black right triangle
△|White up triangle
▽|White down triangle
«|Left double angle quote (guillemet)
»|Right double angle quote (guillemet)
‹|Single left angle quote
›|Single right angle quote
`],
  ['dashes', 'Dashes & hyphens', `
-|Hyphen-minus (keyboard)
‐|Hyphen
‑|Non-breaking hyphen
‒|Figure dash
–|En dash (ranges: 1–5)
—|Em dash (break in a sentence)
―|Horizontal bar
−|Minus sign
⁻|Superscript minus
_|Low line (underscore)
‾|Overline
¯|Macron
~|Tilde
〜|Wave dash
`],
  ['quotes', 'Quotes & apostrophes', `
"|Straight double quote
'|Straight single quote (apostrophe)
“|Left double quote
”|Right double quote
‘|Left single quote
’|Right single quote (typographic apostrophe)
„|Low double quote (German)
‚|Low single quote
′|Prime (feet, minutes)
″|Double prime (inches, seconds)
‴|Triple prime
\`|Grave accent (backtick)
´|Acute accent
「|Left corner bracket (Japanese quote)
」|Right corner bracket
`],
  ['currency', 'Currency', `
$|Dollar
€|Euro
£|Pound sterling
¥|Yen / Yuan
₹|Indian rupee
¢|Cent
₩|Won
₽|Russian ruble
₺|Turkish lira
₪|New shekel
₫|Vietnamese dong
₦|Naira
₱|Peso
฿|Thai baht
₴|Hryvnia
₿|Bitcoin
¤|Generic currency sign
`],
  ['maths', 'Maths', `
×|Multiplication sign
÷|Division sign
±|Plus-minus
∓|Minus-plus
≠|Not equal
≈|Almost equal
≡|Identical to
≤|Less than or equal
≥|Greater than or equal
≪|Much less than
≫|Much greater than
∞|Infinity
√|Square root
∛|Cube root
∑|Sum (sigma)
∏|Product
∫|Integral
∂|Partial derivative
∆|Increment (delta)
∇|Nabla
∈|Element of
∉|Not an element of
⊂|Subset of
⊃|Superset of
∪|Union
∩|Intersection
∅|Empty set
∀|For all
∃|There exists
¬|Not sign
∧|Logical and
∨|Logical or
⊕|Circled plus (XOR)
∝|Proportional to
∠|Angle
⊥|Perpendicular
∥|Parallel
°|Degree
‰|Per mille
‱|Per ten thousand
µ|Micro sign
`],
  ['fractions', 'Fractions, superscripts & subscripts', `
½|One half
⅓|One third
⅔|Two thirds
¼|One quarter
¾|Three quarters
⅕|One fifth
⅛|One eighth
⅜|Three eighths
⅝|Five eighths
⅞|Seven eighths
⁄|Fraction slash
⁰|Superscript 0
¹|Superscript 1
²|Superscript 2 (squared)
³|Superscript 3 (cubed)
⁴|Superscript 4
⁵|Superscript 5
⁶|Superscript 6
⁷|Superscript 7
⁸|Superscript 8
⁹|Superscript 9
⁺|Superscript plus
ⁿ|Superscript n
₀|Subscript 0
₁|Subscript 1
₂|Subscript 2
₃|Subscript 3
₄|Subscript 4
₅|Subscript 5
₆|Subscript 6
₇|Subscript 7
₈|Subscript 8
₉|Subscript 9
`],
  ['legal', 'Legal & typography', `
©|Copyright
®|Registered trademark
™|Trademark
℠|Service mark
§|Section sign
¶|Pilcrow (paragraph)
†|Dagger
‡|Double dagger
№|Numero sign
℗|Sound recording copyright
@|At sign
&|Ampersand
#|Number sign (hash)
¿|Inverted question mark
¡|Inverted exclamation mark
‽|Interrobang
※|Reference mark
⁂|Asterism
`],
  ['shapes', 'Stars, hearts & shapes', `
♥|Black heart suit
♡|White heart suit
❤|Heavy black heart
♠|Spade suit
♣|Club suit
♦|Diamond suit
✿|Black florette
❀|White florette
☀|Sun
☁|Cloud
☂|Umbrella
☃|Snowman
⚡|High voltage
☎|Telephone
✉|Envelope
✂|Scissors
✏|Pencil
⌛|Hourglass
⏰|Alarm clock
☕|Hot beverage
♪|Eighth note
♫|Beamed eighth notes
☺|Smiling face
☹|Frowning face
⚠|Warning sign
⛔|No entry
♻|Recycling symbol
☯|Yin yang
☮|Peace symbol
⚙|Gear
⚑|Black flag
⚐|White flag
`],
  ['box', 'Box drawing & blocks', `
─|Box light horizontal
│|Box light vertical
┌|Box light down and right
┐|Box light down and left
└|Box light up and right
┘|Box light up and left
├|Box light vertical and right
┤|Box light vertical and left
┬|Box light down and horizontal
┴|Box light up and horizontal
┼|Box light vertical and horizontal
═|Box double horizontal
║|Box double vertical
╔|Box double down and right
╗|Box double down and left
╚|Box double up and right
╝|Box double up and left
╭|Box arc down and right
╮|Box arc down and left
╰|Box arc up and right
╯|Box arc up and left
█|Full block
▓|Dark shade
▒|Medium shade
░|Light shade
▀|Upper half block
▄|Lower half block
▌|Left half block
▐|Right half block
`],
  ['keys', 'Keyboard keys', `
⌘|Command key (Mac)
⌥|Option key (Mac)
⌃|Control key (Mac)
⇧|Shift key
⇪|Caps Lock key
⏎|Return key
↵|Enter key
⌫|Backspace / Delete key
⌦|Forward delete key
⎋|Escape key
⇥|Tab key
⇤|Back-tab key
⏏|Eject key
⌨|Keyboard
`],
  ['greek', 'Greek letters', `
α|Alpha
β|Beta
γ|Gamma
δ|Delta
ε|Epsilon
θ|Theta
λ|Lambda
μ|Mu
π|Pi
ρ|Rho
σ|Sigma
τ|Tau
φ|Phi
χ|Chi
ψ|Psi
ω|Omega
Δ|Capital Delta
Σ|Capital Sigma
Π|Capital Pi
Φ|Capital Phi
Ω|Capital Omega (ohm)
`],
];

/** Invisible characters can't be typed reliably in source, so they are listed by code point. */
const SPACES: [number, string][] = [
  [0x20, 'Space'],
  [0xa0, 'No-break space (nbsp)'],
  [0x2002, 'En space'],
  [0x2003, 'Em space'],
  [0x2009, 'Thin space'],
  [0x200a, 'Hair space'],
  [0x2007, 'Figure space'],
  [0x202f, 'Narrow no-break space'],
  [0x3000, 'Ideographic space (full-width)'],
  [0x200b, 'Zero-width space'],
  [0x200c, 'Zero-width non-joiner'],
  [0x200d, 'Zero-width joiner'],
  [0x2060, 'Word joiner'],
  [0xfeff, 'Zero-width no-break space (BOM)'],
  [0xad, 'Soft hyphen'],
  [0x09, 'Tab'],
];

const GROUPS_FROM_TEXT: SymbolGroup[] = RAW.map(([id, title, body]) => ({
  id,
  title,
  symbols: body
    .split('\n')
    .filter((l) => l.includes('|'))
    .map((l) => {
      const i = l.lastIndexOf('|');
      return { ch: l.slice(0, i), name: l.slice(i + 1).trim() };
    })
    .filter((s) => s.ch.length > 0),
}));

export const SYMBOL_GROUPS: SymbolGroup[] = [
  ...GROUPS_FROM_TEXT.slice(0, 5),
  { id: 'spaces', title: 'Spaces & invisible characters', symbols: SPACES.map(([cp, name]) => ({ ch: String.fromCodePoint(cp), name })) },
  ...GROUPS_FROM_TEXT.slice(5),
];

/** Character → everyday name, for every symbol above plus the printable ASCII names. */
export const SYMBOL_NAME = new Map<string, string>();
for (const g of SYMBOL_GROUPS) for (const s of g.symbols) if (!SYMBOL_NAME.has(s.ch)) SYMBOL_NAME.set(s.ch, s.name);
