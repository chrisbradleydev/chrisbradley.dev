import {httpBatchLink, loggerLink, createTRPCClient} from '@trpc/client'
import {type inferRouterInputs, type inferRouterOutputs} from '@trpc/server'
import superjson from 'superjson'
import type {AppRouter} from '~/server/api'
import {createTRPCContext} from '@trpc/tanstack-react-query'
import {
  QueryClient,
  type DehydratedState,
  QueryClientProvider,
  HydrationBoundary,
} from '@tanstack/react-query'
import {useState} from 'react'
import type {AppType} from 'next/app'

function getBaseUrl() {
  if (typeof window !== 'undefined') {
    return ''
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`
  }
  return `http://localhost:${process.env.PORT ?? 3000}`
}

// https://trpc.io/docs/v11/react#3-create-trpc-hooks
export const {TRPCProvider, useTRPC, useTRPCClient} =
  createTRPCContext<AppRouter>()

/**
 * Was `config` in `createTRPCNext`. `withTRPC` calls it once per mount,
 * on the server and in the browser, without `ctx`.
 */
function getConfig() {
  return {
    // https://trpc.io/docs/v11/client/links
    links: [
      loggerLink({
        enabled: opts =>
          process.env.NODE_ENV === 'development' ||
          (opts.direction === 'down' && opts.result instanceof Error),
      }),
      httpBatchLink({
        // https://trpc.io/docs/data-transformers
        transformer: superjson,
        url: `${getBaseUrl()}/api/trpc`,
      }),
    ],
    // https://tanstack.com/query/v5/docs/reference/QueryClient
    // queryClientConfig: { defaultOptions: { queries: { staleTime: 60 } } },
  }
}

export function makeTRPCClient() {
  return createTRPCClient<AppRouter>({
    links: getConfig().links,
  })
}

export function makeQueryClient() {
  return new QueryClient()
}

/**
 * Was `trpc.withTRPC`. Provides the tRPC and query clients to the app, and
 * hydrates the `trpcState` a page's `getStaticProps` or
 * `getServerSideProps` returns.
 */
export function withTRPC<TInitialProps extends object>(
  App: AppType<TInitialProps>,
): AppType<TInitialProps> {
  const WithTRPC: AppType<TInitialProps> = props => {
    const [queryClient] = useState(makeQueryClient)
    const [trpcClient] = useState(makeTRPCClient)

    const pageProps = props.pageProps as
      | {
          trpcState?: unknown
        }
      | undefined

    const state: DehydratedState | undefined = !pageProps?.trpcState
      ? undefined
      : superjson.deserialize(
          pageProps.trpcState as Parameters<typeof superjson.deserialize>[0],
        )

    return (
      <QueryClientProvider client={queryClient}>
        <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
          <HydrationBoundary state={state}>
            <App {...props} />
          </HydrationBoundary>
        </TRPCProvider>
      </QueryClientProvider>
    )
  }

  const appGetInitialProps = App.getInitialProps?.bind(App)

  if (appGetInitialProps) {
    // Like classic `withTRPC`: Next.js gets `{ pageProps }`, never `undefined`
    WithTRPC.getInitialProps = async ctx => {
      const initialProps = (await appGetInitialProps(ctx)) as {
        pageProps?: unknown
      }

      return {
        pageProps: initialProps.pageProps ?? {},
      } as unknown as TInitialProps
    }
  }

  return WithTRPC
}

// inference helper for inputs
export type RouterInput = inferRouterInputs<AppRouter>

// inference helper for outputs
export type RouterOutput = inferRouterOutputs<AppRouter>
