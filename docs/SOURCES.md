# Uzbek Sign Language sources — licence research

Checked 2026-11-28. "Publicly visible" was **not** treated as "free to reuse". Nothing was scraped, downloaded,
mirrored or used for training.

| Source | What it offers | Licence / terms found | Status |
| --- | --- | --- | --- |
| https://imo-ishora.uz/ | UzSL platform by «SHAROIT PLYUS» public association of disabled people (Tashkent); 2,000+ signs, video demonstrations, YouTube channel | Footer "© 2026. Barcha huquqlar himoyalangan"; no licence, terms or API found | Permission required. Contact: imoishora.uz@gmail.com |
| https://sharoitplus.uz/ | Not readable (server error at check time) | — | Re-check |
| https://handex.uz/ | Page content not readable (title only) | — | Re-check |
| https://www.remu.uz/ | Text/speech → 3D avatar, camera → text, 5,000+ word video dictionary, academy, Android app | "© 2026 Barcha huquqlar himoyalangan"; links to terms/privacy (not reviewed); no API | Permission required |
| https://github.com/akkomron/uzslr-isolated-dynamic | Isolated dynamic sign recognition: 50 signs, 10 participants + teacher (School No. 101, Tashkent), written consent reported, MediaPipe landmarks, CNN-Transformer; reported ≈92 % val / ≈87 % test (80/10/10 split); `.pth` weights in repo | **No LICENSE file** → all rights reserved by default | Permission required; accuracy not independently verified |

## How to add content legally

1. Obtain an open licence (e.g. CC BY) or written permission that covers hosting/redistribution (and, separately,
   model training if intended). Record the reference in `permissionRef`.
2. For own recordings: signed consent from each signer; store the consent reference; name the signer only if they
   agreed.
3. Have each sign and each phrase template reviewed by a UzSL expert or qualified Deaf contributor; enter their name
   and date.
4. Add via `/admin` (uploads to the `sign-videos` bucket). The database refuses to publish incomplete entries.
5. Never label another country's sign language as UzSL.
