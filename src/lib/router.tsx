import { createBrowserRouter, Outlet, type RouteObject } from 'react-router'
import { AuthProvider } from '../features/auth/AuthProvider'
import { LoginPage } from '../features/auth/LoginPage'
import { RegisterPage } from '../features/auth/RegisterPage'
import { RequireAuth } from '../features/auth/RequireAuth'
import { BusinessLayout } from '../features/business/BusinessLayout'
import { HomePage } from '../features/home/HomePage'
import { NotFoundPage } from '../features/home/NotFoundPage'
import { QueuePanelPage } from '../features/queues/QueuePanelPage'
import { QueuesListPage } from '../features/queues/QueuesListPage'
import { MyTicketPage } from '../features/tickets/MyTicketPage'
import { TakeTicketPage } from '../features/tickets/TakeTicketPage'

export const routes: RouteObject[] = [
  {
    element: (
      <AuthProvider>
        <Outlet />
      </AuthProvider>
    ),
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/q/:queueId', element: <TakeTicketPage /> },
      { path: '/t/:ticketId', element: <MyTicketPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <BusinessLayout />,
            children: [
              { path: '/dashboard', element: <QueuesListPage /> },
              {
                path: '/dashboard/queues/:queueId',
                element: <QueuePanelPage />,
              },
            ],
          },
        ],
      },
      // Catches every other address so a typo lands on a friendly page.
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
