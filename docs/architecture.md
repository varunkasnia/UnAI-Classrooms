# Architecture

A single CPU host can run the reverse proxy, Next.js App Router service and Django API, with a colocated PostgreSQL pilot database. The browser uses same-origin requests under `/api/v1/`. Redis, queues, server-side continuous simulation, GPUs, payment processing and email delivery are outside the baseline.

| Area | Implementation |
|---|---|
| Web | Next.js, React, TypeScript strict mode, Tailwind, React Query, Zustand, React Hook Form, Zod, KaTeX and Recharts |
| API | Django and Django REST Framework, session authentication, PostgreSQL, generated OpenAPI |
| Simulation | Pure TypeScript, React Konva, Web Worker, discrete-event sorting, fixed 1/120 s time step |
| Evidence | Scene, engine version, seed, tick count, rubric revision, verification results and written observations |

The authenticated session determines the institution. Each enrollment pins a published or historical course version. Editing requires a draft copy, review and atomic publication. Assigning a new course version does not move existing enrollments. Planned entries record objectives, components, proposed exercises and acceptance criteria. The review workflow currently supports publishing catalogue changes. Launching a future workshop requires a registered models-and-assessment release.

Chapter JSON stores structured plain-text blocks and quiz definitions. The server withholds quiz answers until it scores a submitted attempt. Drafts use optimistic revision checks. Browser recovery copies are scoped by account and institution and cleared on logout on that device. Attempt writes use an explicit idempotency key. Grade changes append a separate review with an audit reason. Catalogue art is public and local. No private media upload route is exposed.

## Chapter 01 model

The base defines the origin. The two rotary joints move an ideal rigid arm in a plane. IK selects the nearest feasible branch and rejects singular origin and unreachable targets. Target motion is linear in joint space, speed limited, with obstacle checks at no more than 0.002 rad per joint per substep. Collision checking uses fixture rectangles inflated by 21 mm for approximate link width and between-sample margin. It does not model mesh contact, self-collision or tool geometry. Virtual lifting and jaw states use a configurable dwell. The guide's stationary conveyor holds the current workpiece at the pick point. Continuous mode can fail if a part passes out of reach before pickup. Workpieces are processed sequentially, with the next fed after return.

The worker reports at up to 25 snapshots per second, limits catch-up and pauses after a large scheduling gap. The main thread updates the Konva arm via requestAnimationFrame and holds 240 signal samples. The timing display samples binary states around 9 Hz of simulation time at normal speed. Display time resolution decreases at accelerated speed. Event log timing comes directly from simulation ticks. There is no network request per animation frame.

The API runs the same versioned TypeScript engine via a subprocess restricted to 24,000-character payloads, 21,601 ticks, and three seconds of wall clock. Replay uses an allowlisted schema and fixed entry point. This deliberately avoids maintaining a second implementation. Failures and placements are derived by the replay and cannot be declared by a client. Evidence describes a deterministically successful configuration and run, since the server cannot attest how a student assembled it.

## References and assets

All illustrations and teaching text were authored for PracticX. The KRMU handbook was identified as inspiration in the brief. The actual handbook was not attached. The curriculum is an original adaptation for instructor validation, with no institutional endorsement represented. See [asset manifest](assets.md).
