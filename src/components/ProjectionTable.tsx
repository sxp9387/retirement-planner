import { formatCurrency } from '../lib/format'
import type { YearProjection } from '../lib/retirement'

interface ProjectionTableProps {
  rows: YearProjection[]
}

export function ProjectionTable({ rows }: ProjectionTableProps) {
  return (
    <details className="card table-card">
      <summary>Year-by-year table</summary>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Age</th>
              <th scope="col">Salary</th>
              <th scope="col">You saved</th>
              <th scope="col">Employer match</th>
              <th scope="col">Balance</th>
              <th scope="col">Balance (today's $)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.age}>
                <th scope="row">{row.age}</th>
                <td>{formatCurrency(row.salary)}</td>
                <td>{formatCurrency(row.employeeContribution)}</td>
                <td>{formatCurrency(row.employerMatch)}</td>
                <td>{formatCurrency(row.balance)}</td>
                <td>{formatCurrency(row.realBalance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
