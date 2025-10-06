import React from 'react'
import ReactDOM from 'react-dom/client'
import { RouterProvider, createBrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from './App'
import Overview from './pages/Overview'
import Performance from './pages/Performance'
import Recommendations from './pages/Recommendations'
import Sales from './pages/Sales'
import ErrorPage from './pages/ErrorPage'
import Demo from './pages/Demo'
import './styles.css'

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <Overview /> },
      { path: 'performance', element: <Performance /> },
      { path: 'recommendations', element: <Recommendations /> },
      { path: 'sales', element: <Sales /> },
      { path: 'demo', element: <Demo /> },
      { path: '*', element: <ErrorPage /> },
    ],
  },
])

const queryClient = new QueryClient()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </React.StrictMode>
)


