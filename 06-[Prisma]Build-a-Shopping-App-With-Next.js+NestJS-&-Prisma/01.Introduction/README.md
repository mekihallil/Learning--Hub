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





## 🎨 2. Install Material UI in Next.js

This setup is **Material UI v9** with the **Next.js 16 App Router**.

### Create the Project
```bash
npx create-next-app@latest my-app --typescript --app --src-dir
cd my-app
```

### Install the Packages
```bash
npm install @mui/material @emotion/react @emotion/styled
npm install @mui/material-nextjs @emotion/cache
npm install @mui/icons-material      # optional
```
| Package | Job |
|---|---|
| `@mui/material` | The components |
| `@emotion/react`, `@emotion/styled` | Styling engine |
| `@mui/material-nextjs` | Puts server-rendered CSS in the right place |

### Create the Theme
`src/theme.ts`
```ts
"use client";
import { createTheme } from "@mui/material/styles";

const theme = createTheme({ cssVariables: true });

export default theme;
```

### Wrap the Root Layout
`src/app/layout.tsx`
```tsx
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { Roboto } from "next/font/google";
import theme from "@/theme";

const roboto = Roboto({
  weight: ["300", "400", "500", "700"],
  subsets: ["latin"],
  display: "swap",
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={roboto.className}>
      <body>
        <AppRouterCacheProvider>
          <ThemeProvider theme={theme}>
            <CssBaseline />
            {children}
          </ThemeProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
```

### Link Wrapper
Passing `next/link` to a `component` prop from a Server Component throws an error. Wrap it once:

`src/components/Link.tsx`
```tsx
"use client";
import Link from "next/link";

export default Link;
```

### Test It
`src/app/page.tsx`
```tsx
import Button from "@mui/material/Button";
import Link from "@/components/Link";

export default function Home() {
  return (
    <Button component={Link} href="/login" variant="contained">
      Log in
    </Button>
  );
}
```

> ⚠️ **Warning:** The generated `globals.css` can clash with `CssBaseline`. Remove its import unless you need it (or you use Tailwind).

> 🏆 **Golden Rule:** **Set up the cache provider and theme once, in the root layout.**






## 🔐 3. Auth Routes Foundation

This lays out the **routes and protection points**. It does **not** authenticate anyone yet.

### Route Structure

The register page follows the same shape, with `autoComplete="new-password"` and a link back to `/login`. The forms get their Server Actions in the next step.

### Who Checks What
| Layer | Check |
|---|---|
| `proxy.ts` | Quick redirect if the cookie is missing |
| Pages, Server Actions, route handlers | The real check, next to the data |

> ⚠️ **Warning:** Right now **any** cookie named `session` gets in. Add token verification before putting private data behind these routes.

> 🏆 **Golden Rule:** **The proxy redirects; the server code next to your data authorizes.**

