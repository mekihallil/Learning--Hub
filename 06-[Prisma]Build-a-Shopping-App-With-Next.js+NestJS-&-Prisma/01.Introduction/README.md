## 🗂️ 1. Project Structure

This topic is **Next.js 16 with the App Router** and a `src/` folder.

### Folder Layout
```

├── public/                  # static files (images, icons)
├── src/
│   ├── app/                 # routes
│   │   ├── (auth)/          # login, register
│   │   ├── layout.tsx       # root layout
│   │   └── page.tsx         # "/"
├── next.config.ts
├── tsconfig.json
└── package.json
```

### Special Files in `app/`
| File | Job |
|---|---|
| `page.tsx` | The UI of a route. Makes the route public |
| `layout.tsx` | Shared wrapper that stays mounted between its pages |
| `loading.tsx` | Loading state |
| `error.tsx` | Error boundary (must be a Client Component) |
| `not-found.tsx` | 404 UI |
| `route.ts` | API endpoint |

### Routing Rules
| Folder | URL |
|---|---|
| `app/about/page.tsx` | `/about` |
| `app/blog/[slug]/page.tsx` | `/blog/hello` |
| `app/(auth)/login/page.tsx` | `/login` (the group name is left out) |
| `app/_components/` | Not routable (private folder) |

### Server vs Client Components
Components in `app/` are **Server Components** by default. Add `'use client'` only for state, effects, event handlers or browser APIs.

### Path Alias
```ts
import Link from "@/components/Link";   // "@/*" points to "./src/*"
```

> ⚠️ **Warning:** A folder cannot hold both `page.tsx` and `route.ts` for the same URL.

> 🏆 **Golden Rule:** **`app/` is for routing.** Keep reusable code in `components/` and `lib/`.