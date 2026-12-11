/** ภาคเรียนในปีงบประมาณ (ปีงบ 2570 = 2/2569 และ 1/2570) */
export function semestersOf(fiscalYear) {
  const fy = Number(fiscalYear)
  return [`2/${fy - 1}`, `1/${fy}`]
}
