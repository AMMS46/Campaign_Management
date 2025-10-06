import { ReactNode } from 'react'
import { Info, CheckCircle2, AlertTriangle, AlertCircle } from 'lucide-react'

type Variant = 'info' | 'success' | 'warning' | 'danger'

export default function InsightPill({
  children,
  variant = 'info',
  icon,
}: {
  children: ReactNode
  variant?: Variant
  icon?: ReactNode
}) {
  const classes = {
    info: 'insight-pill insight-info',
    success: 'insight-pill insight-success',
    warning: 'insight-pill insight-warning',
    danger: 'insight-pill insight-danger',
  }[variant]

  const defaultIcon = {
    info: <Info size={14} />,
    success: <CheckCircle2 size={14} />,
    warning: <AlertTriangle size={14} />,
    danger: <AlertCircle size={14} />,
  }[variant]

  return (
    <span className={classes}>
      {icon ?? defaultIcon}
      {children}
    </span>
  )
}







