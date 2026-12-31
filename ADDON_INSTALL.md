# TECH RESCUE — Additional Features Add-on

ഈ Add-on നിങ്ങളുടെ പഴയ ഫയലുകളിൽ ഒന്നും മാറ്റം വരുത്താതെ തന്നെ (overwrite ചെയ്യാതെ) ഗിറ്റ്ഹബ്ബിലേക്ക് ആഡ് ചെയ്യാൻ വേണ്ടി തയ്യാറാക്കിയതാണ്.

## ഉൾപ്പെടുത്തിയിരിക്കുന്ന ഫീച്ചറുകൾ
1. **Profile Tab** — DP (Profile Picture), പേര്, ഫോൺ നമ്പർ, ഇമെയിൽ, Role/Bio എന്നിവ ആഡ് ചെയ്യാനും എഡിറ്റ് ചെയ്യാനും.
2. **Shortcuts Editor** — നിലവിലുള്ള ഷോർട്ട്കട്ടുകൾ എഡിറ്റ് ചെയ്യാനും പുതിയത് Add / Delete ചെയ്യാനും.
3. **Dashboard Home Editor** — ഹോം സ്ക്രീനിലെ Badge, Heading, Description ടെക്സ്റ്റുകൾ മാറ്റാൻ.
4. **Web App Profile (Branding)** — വെബ് ആപ്പിന്റെ Logo, Name, Subtitle എന്നിവ എഡിറ്റ് ചെയ്യാൻ.
5. **Low-Size Photo Upload** — ഡെസ്ക്ടോപ്പിൽ നിന്ന് ഫോട്ടോകൾ Auto-compress ചെയ്ത് അപ്‌ലോഡ് ചെയ്യാൻ.

## ഗിറ്റ്ഹബ്ബിൽ (GitHub) ആഡ് ചെയ്യുന്ന വിധം
1. ഈ ZIP-ലെ `css/addons.css` നിങ്ങളുടെ repo-യിലെ `css/` ഫോൾഡറിലും, `js/addons.js` നിങ്ങളുടെ `js/` ഫോൾഡറിലും അപ്‌ലോഡ് ചെയ്യുക.
2. നിങ്ങളുടെ നിലവിലുള്ള `index.html` തുറന്ന് താഴെ പറയുന്ന **2 വരികൾ മാത്രം** ചേർക്കുക:
   - `</head>`-ന് തൊട്ടുമുമ്പ്:
     ```html
     <link rel="stylesheet" href="css/addons.css" />
     ```
   - `</body>`-ന് തൊട്ടുമുമ്പ്:
     ```html
     <script src="js/addons.js"></script>
     ```
3. Commit ചെയ്ത് Save ചെയ്താൽ ഉടൻ തന്നെ Settings മോഡലിൽ പുതിയ 5 ടാബുകൾ ലഭ്യമാകും.
