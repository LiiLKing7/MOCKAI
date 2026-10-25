---
name: mockai-ui-kit
description: Enforces the authentic second.html Neo-Brutalist Paper UI Kit, iconic.html BilimIcon graphics, full-screen immersive layouts (STRICTLY FORBIDS tiny centered cards with dead empty whitespace), and tactile animations for all MockAi platform components.
---

# MockAi UI Kit & Architecture Design System

Bu Skill MockAi platformasidagi har qanday yangi sahifa, komponent, modal yoki trenajyor yaratilganda va tahrirlanganda qat'iy amal qilinishi shart bo'lgan **yagona qonun-qoidalar majmuasidir**.

---

## 1. Asosiy Qoida: UI Kit Manbai (`second.html`)

Platformadagi har bir element faqat `second.html` uslubida bo'lishi shart. Tasodifiy Tailwind ranglari yoki begona shablonlar qat'iyan man etiladi.

### Ranglar Palitrasi (CSS Tokens)
- **Fon (Background):** `var(--paper)` (`#fdfcf0` yoki `#fdfbf4` — iliq qog'oz foni)
- **Kartochka (Surface):** `var(--card)` (`#fffef8` — oq qog'oz)
- **Yumshoq konteyner:** `var(--soft)` (`#f5f2e4`)
- **Kontur va siyoh:** `var(--ink)` (`#1a1a1a` — qalin qora siyoh)
- **Matn (Muted):** `var(--mut)` (`#706f64`)
- **Ajratuvchi chiziq:** `var(--line)` (`#d6d1c0`)
- **Yorqin Urg'u Ranglari (Accents):**
  - To'q sariq (Brand/Action): `var(--o)` (`#ff5722`)
  - Sariq/Oltin (Reward/Target): `var(--y)` (`#ffd84d`)
  - Yashil (Success/Record): `var(--g)` (`#b6ef88`)
  - Havo rang (Reading/Info): `var(--b)` (`#a8d9ff`)
  - Binafsha (Speaking/Listening): `var(--p)` (`#d9c3ff`)
  - Qizil (Alert/Mistake): `var(--r)` (`#ff8f85`)

### Tugmalar (`.btn`)
Barcha tugmalar `second.html` dagi qalin neobrutalizm xususiyatlariga ega bo'lishi shart:
- **Kontur:** `3px solid #1a1a1a` (kichik tugmalar uchun `2.5px`)
- **Burchak radiusi:** Asimmetrik qog'oz burchaklari (`border-radius: 13px`, `.sm` uchun `10px`, `.lg` uchun `15px`)
- **Qattiq soya:** `box-shadow: 4px 4px 0 #1a1a1a` (`.sm` uchun `3px 3px 0 #1a1a1a`)
- **Hover holati:** `transform: translateY(-2px); box-shadow: 6px 6px 0 #1a1a1a;`
- **Active (bosilganda):** `transform: translate(3px, 3px); box-shadow: 1px 1px 0 #1a1a1a;`
- **Rang klasslari:** `.btn.orange`, `.btn.blue`, `.btn.gold`, `.btn.green`, `.btn.purple`, `.btn.red`, `.btn.out` (oq kartochka)

### Badglar (`.badge`)
- **Format:** `display: inline-flex; border: 2px solid #1a1a1a; border-radius: 99px; font-weight: 900; font-size: 11px/12px;`
- **Ranglar:** `.bg` (yashil), `.bb` (ko'k), `.by` (sariq), `.bp` (binafsha/qog'oz), `.br` (qizil)
- Asimmetrik burilish: `rotate: -1deg` yoki `rotate: 1.2deg` qog'oz tebranishi bilan.

### Inputlar va Checkboxlar
- **Inputlar:** `border: 3px solid #1a1a1a; border-radius: 13px; font-weight: 800; background: #fffef8;`
- **Focus:** `outline: 0; box-shadow: 4px 4px 0 #ff5722; transform: translate(-1px, -1px);`
- **Checkboxlar:** `second.html` dagi organik burchakli checkbox (`border-radius: 8% 92% 12% 88%`), bosilganda `@keyframes splash` sakrash effekti bilan.

---

## 2. Ikonkalar Qoidasi (`iconic.html` & `BilimIcon`)

1. **Begona ikonkalardan foydalanilmaydi:**
   - Lucide, FontAwesome, Material Icons yoki oddiy emoji-placeholderlar ishlatilmaydi.
2. **Faqat `iconic.html` va `<BilimIcon />`:**
   - `<BilimIcon name="book" size={24} />`, `<BilimIcon name="target" />`, `<BilimIcon name="mic" />`, `<BilimIcon name="clock" />`, `<BilimIcon name="quiz" />`, `<BilimIcon name="trophy" />` va boshqalar.
3. **Qog'oz Ikonka Uslubi:**
   - `stroke: #1a1a1a`, `stroke-width: 2.2px/2.5px`, qatlamli rangli qog'oz to'ldirish (`fill`).
   - Hover qilganda qog'oz tebranishi (wiggle: `@keyframes wg` yoki bounce: `@keyframes bn`).

---

## 3. QAT'IY LAYOUT QOIDASI: Ekranni To'liq Qoplash (Anti-Desert Mandate)

> **TAQIQLANGAN KATTA XATO (ANTI-PATTERN):**
> Katta 1080p ekranning qoq o'rtasiga kichkinagina (400x500px) bitta kartochkani joylashtirib, atrofida ulkan bo'sh cho'l (bo'sh oq/krem joy) qoldirish **QAT'IYAN TAQIQLANADI**!

### Qanday bajarilishi shart:
1. **Ekranni To'liq Egallash (Screen-Filling Layout):**
   - Sahifalar va modal/start ekranlari butun ekranni ergonomik to'ldirishi kerak (`w-full min-h-[calc(100vh-64px)]`, `max-w-[1520px] mx-auto px-4 sm:px-6`).
2. **Katta Elementlar va Split-Screen (Ko'p Ustunli Arxitektura):**
   - Agar bitta bo'lim (masalan, Listening Testga kirish) bo'lsa, uni kichik qilib o'rtaga qo'yma!
   - **Chap ustun (55-60%):** Katta, qalin bosh sarlavha, interaktiv sinov audio-pleyeri/vizualayzeri, audio sifatini tekshirish tugmasi, CEFR ko'nikmasi haqida batafsil ma'lumot, katta asosiy harakat tugmasi (`.btn.orange.lg`).
   - **O'ng ustun (40-45%):** Imtihon qoidalari (Part 1, 2, 3), CEFR ball mezonlari, avatar-murabbiyning maslahati, shaxsiy rekord va avvalgi natijalar vidjeti.
3. **Maksimal Foydali Ma'lumot (High Information Density):**
   - Har bir bo'shliq o'quvchi uchun foydali CEFR bilimlari, qulay qog'oz teglari va jonli elementlar bilan to'ldiriladi.
   - Ortiqcha bo'sh joy qoldirmaslik uchun padding va marginlar zich (12px–20px) ushlanadi.

---

## 4. Animatsiyalar va Taktil Hissiyot

1. **Sahifaga kirish (Entrance):**
   - Elementlar paydo bo'lganda X-Ray o'yinidagi kabi qog'oz pop animatsiyalaridan foydalaniladi:
     - Navbar: `.anim-paper-header`
     - Asosiy karta/matn: `.anim-paper-passage`
     - Yon panellar/kartalar: `.anim-paper-aside`
2. **Hover & Bosish:**
   - Barcha interaktiv kartalar va tugmalarda 3D taktil sakrash (`hover:-translate-y-1 hover:shadow-[6px_6px_0_#1a1a1a]`, `active:translate-x-1 active:translate-y-1`).
