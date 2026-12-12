import { createBrowserRouter } from 'react-router'
import { LoginPage } from '../features/auth/LoginPage'
import { RegisterPage } from '../features/auth/RegisterPage'
import { HomePage } from '../features/home/HomePage'
import { QueuePanelPage } from '../features/queues/QueuePanelPage'
import { QueuesListPage } from '../features/queues/QueuesListPage'
import { MyTicketPage } from '../features/tickets/MyTicketPage'
import { TakeTicketPage } from '../features/tickets/TakeTicketPage'

export const router = createBrowserRouter([
  { path: '/', element: <HomePage /> },
  { path: '/q/:queueId', element: <TakeTicketPage /> },
  { path: '/t/:ticketId', element: <MyTicketPage /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/dashboard', element: <QueuesListPage /> },
  { path: '/dashboard/queues/:queueId', element: <QueuePanelPage /> },
])
