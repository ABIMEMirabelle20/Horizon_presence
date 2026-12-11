import { Badge } from './ui'

const ATTENDANCE = {
  present: { tone: 'success', label: 'Présent' },
  absent: { tone: 'error', label: 'Absent' },
  retard: { tone: 'warning', label: 'Retard' },
  excused: { tone: 'info', label: 'Justifié' },
}
const REQUEST = {
  attente_parent: { tone: 'info', label: 'À valider par le parent' },
  en_attente: { tone: 'warning', label: 'En attente' },
  acceptee: { tone: 'success', label: 'Acceptée' },
  refusee: { tone: 'error', label: 'Refusée' },
}

export const AttendanceBadge = ({ status, label }) => <Badge tone={ATTENDANCE[status]?.tone || 'neutral'}>{label || ATTENDANCE[status]?.label || status}</Badge>
export const RequestBadge = ({ status }) => <Badge tone={REQUEST[status]?.tone || 'neutral'}>{REQUEST[status]?.label || status}</Badge>
/** Badge selon un taux de présence (≥ 90 vert, ≥ 80 orange, sinon rouge). */
export const RateBadge = ({ value, children }) => <Badge tone={value >= 90 ? 'success' : value >= 80 ? 'warning' : 'error'} dot={false}>{children ?? `${value} %`}</Badge>
