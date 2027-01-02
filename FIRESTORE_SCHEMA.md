# FirstClass — Firestore data model

## `faculties/{facultyId}`
```
{ name: "Sciences" }
```

## `courses/{courseCode}`  e.g. courses/MTH101
```
{
  code: "MTH101",
  title: "Elementary Mathematics I",
  facultyId: "sciences",
  creditUnits: 3,              // set by admin — CGPA calc skips courses missing this
  chapters: [
    {
      id: "ch1",
      title: "Limits and Continuity",
      topics: [
        {
          id: "topic3",
          title: "The limit of a function",
          notes: "<rich text / markdown note content>",
          questions: [
            {
              id: "q1",
              prompt: "Evaluate lim(x→2) (x²−4)/(x−2)",
              options: ["0", "4", "Undefined", "2"],
              correctIndex: 1,
              explanation: "Factor the numerator..."
            }
          ]
        }
      ]
    }
  ]
}
```

## `users/{uid}`
```
{
  phoneNumber: "080...",       // login credential (mapped to synthetic email)
  username: "jozzy_100l",
  email: "jozzy@example.com",  // profile only, not a login credential
  faculty: "sciences",
  courses: ["MTH101", "CHM101"],  // courses the student has added
  streak: 4,
  lastActiveDate: "2026-08-07",
  createdAt: "..."
}
```

## `users/{uid}/testAttempts/{attemptId}`
One per completed test on a single course.
```
{
  courseCode: "MTH101",
  score: 84,                   // out of 100
  takenAt: "...",
  topicResults: [
    { topicId: "topic3", topicName: "The limit of a function", correct: 4, total: 5 }
  ]
}
```
Used to: show the per-course grade, feed `findWeakTopics()`, and feed `calculateGPA()`
by taking each course's latest (or best) attempt as its "score" input.

## `users/{uid}/examAttempts/{attemptId}`
One per cross-course "exam" — the full result-slip experience.
```
{
  takenAt: "...",
  courseResults: [
    { courseCode: "MTH101", score: 84, creditUnits: 3 },
    { courseCode: "CHM101", score: 77, creditUnits: 3 }
  ],
  gpa: 4.17
}
```

## Notes on why it's structured this way
- Courses are top-level documents (not nested under faculty) so a course can
  theoretically be shared across faculties later without duplicating content.
- `creditUnits` lives on the course, not hardcoded in the CGPA util, so you
  can correct it per course as you send in real course data.
- Weak topics aren't a separate collection — they're derived on the fly from
  `topicResults` in test attempts via `findWeakTopics()`, so there's nothing
  to keep in sync.

## Where results are stored today (important)
Tests, practice runs and the in-progress test draft are saved **on the student's own device**
(`src/lib/store.js`, browser localStorage), so scores, CGPA and weak topics work with no account
and offline. Nothing about results is in Firestore yet. Consequence: results do not follow a
student to another phone or browser. To add cloud sync later, mirror `recordTest` and
`recordTopicPractice` into `users/{uid}/testAttempts` and `users/{uid}/topicResults`; no screen
needs to change because every screen reads through `store.js`.

## Admin-written fields on `users/{uid}`
Set only by the Vercel admin API (students are blocked from editing them by `firestore.rules`):
```
plan: "free" | "paid"
planUntil: ISO date or null     // paid plans with a date drop back to free by themselves
planSetAt: ISO date
disabled: boolean               // blocked account
mustChangePassword: boolean     // set on reset, cleared by the student
```

## Department (programme) on `users/{uid}`
```
programme: "life-sciences" | "industrial-physics" | ... | "none" | null   // see src/data/programmes.js
courses:   ["BIO101", ..., "COS102~IMT"]   // ids; "CODE~DEPT" only when one department's course shares a code with a different course
```

## Department (information only)
`department: "Physics"` on `users/{uid}`: free text the student typed (max 80 characters), optional. It never changes which courses they see.
Suggestions per faculty live in `src/data/departments.js`; the admin page counts and searches by it.

## payments/{paystackReference}
Written only by the server (api/_lib/pay.js) after Paystack confirms a payment. One document per payment, so a payment can never unlock twice.
Fields: uid, amountNgn, days, paidAt, planUntil. Admins can read; nobody else can.


## config/app
App-wide settings, readable by any signed-in student, written only by the admin API (action `setAppConfig`).
- `freeMode` (boolean): true opens every paywall for everyone.
- `examDate` (string `YYYY-MM-DD`, or empty to hide the countdown) and `examLabel` (string, up to 60 characters).
- `updatedAt`, `updatedBy`.

## Promoters, referrals, payouts, messages (all written only by the admin API)
- `promoters/{uid}`: `code`, `username`, `active`, `bank` (`bankName`, `accountNumber`, `accountName`) or null. A promoter reads their own; the admin reads all.
- `promoterCodes/{CODE}`: `uid`, `active`. Server only; the public sign-up check goes through `/api/referral`.
- `referrals/{studentUid}`: `promoterUid`, `code`, `studentName`, `joinedAt`, `paid`, and once paid `paidAt`, `commission` (the amount on that day), `paymentRef`. No phone numbers.
- `payouts/{id}`: `promoterUid`, `amount`, `note`, `by`, `at`. Earned = sum of `commission` on paid referrals; paid out = sum of payouts; outstanding = earned minus paid out.
- `users/{uid}`: `referredBy`, `referralCode`, `referredAt` (set by the server only).
- `threads/{studentUid}` (`studentName`, `lastText`, `lastFrom`, `lastAt`, `unreadForAdmin`, `unreadForStudent`, `promoterRequest`) with `messages/{id}` (`from`, `text`, `kind`, `at`).
- `config/app` also holds `promoterRate`.

## Level, pace and promotion fields on `users/{uid}`

Written by the student's own app session (the existing rules already allow this; none of these are protected fields).

| Field | Type | Meaning |
|---|---|---|
| `level` | number (100-500) | The student's level. Missing means 100 (everyone who joined before levels existed). |
| `cgpa` | number 0-5 or null | Optional. Only asked above 100 level. Students above 100 with no CGPA get a dashboard reminder every 3 days. |
| `pace` | `'intensive'` / `'steady'` / `'relaxed'` | Study pace: finish in about 8 / 14 / 24 weeks. |
| `paceStartedAt` | ISO string | When the pace was chosen. The plan is measured from here. |
| `levelHistory` | array | One entry per promotion: `{ level, gpa, promotedAt, courses:[{code, score}] }`. |

Rules in `src/lib/campus.js`: a topic is passed at 50% on its topic test; a course exam is passed at 40/100; promotion needs every course that has notes passed.

## Leaderboards (added Jan 2027)
- `lb_uni`, `lb_exam`: overall board. Doc id = uid. Fields: u (username), a (avatar id), p (tiny photo data URL), xp, wk (week id), wb (XP at week start), wx (XP this week), t.
- `lbw_uni_<monday>`, `lbw_exam_<monday>`: one collection per week. Fields: u, a, p, x (XP this week), t.
- Anyone signed in can read; a student can write only their own doc. XP is reported by the app, so it is not tamper-proof.
- `users/{uid}` gains `avatar` (avatar id) and `photo` (96x96 JPEG data URL).
- Re-publish `firestore.rules` after this update.
