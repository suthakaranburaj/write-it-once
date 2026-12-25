# An empty folder and the kit, the same app twice

Tried on 2026-12-21 on Windows 11 in Antigravity 1.6.1 (command line) with Gemini Helium (High). The kit was at commit `e3bbf76`, without skill packs. **That is one app with one run each, so treat it as a hint.**

Both folders got the same six requests for a small job test app with a pass mark of 75%. Afterwards, the pass mark was changed to 65% by hand, wherever a search for 75 found it. Then 28 results were compared with what they should be: for seven applicants, the result page, the list of rejections, the report and the result mail.

|                                               | Empty folder | With the kit |
| --------------------------------------------- | ------------ | ------------ |
| Wrong results after the change                | 8 of 28      | 0 of 28      |
| Copied blocks of code                         | 9            | 4            |
| Problems another AI found while using the app | 6            | 3            |
| Time to build                                 | 19 min       | 79 min       |
| Tokens                                        | 0.65 million | 2.53 million |

- In the empty folder, the pass mark was in five places, and two of them were maths without the number 75.
- With the kit, four lines contained 75, but only one of them decided anything.
- The time with the kit includes setup (8 minutes). It leaves out 29 minutes in which a script of the AI hung.
- The check script stopped the AI 15 times, most often for copied code and lint errors.
- One of the three problems with the kit was serious: cancelling a question always failed. One more request solved all three, but the four copied blocks stayed.
- Two more runs in an empty folder, one of them with a stronger setting of the model, also gave wrong results after the change: 12 of 32 and 16 of 32.

Setup has become shorter since then, and the Ponytail review after each feature is new. The test hasn't been repeated with either.
