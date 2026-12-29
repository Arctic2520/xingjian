import { initialForm, personA, personB, toss } from '../star/core'
export function sample(id: string) {
  const f = initialForm(id, personA())
  f.p2 = personB()
  f.value =
    (
      {
        zhuge: '定乾坤',
        dream: '水',
        numerology: 'Jean Doe',
        'number-energy': '132574',
        'character-query': '知远',
        'chinese-name': '李知远',
        'chinese-naming': '张',
      } as Record<string, string>
    )[id] || ''
  if (id === 'liuyao') f.throws = Array.from({ length: 6 }, toss)
  f.degree = 12
  f.pillars = ['甲辰', '丙寅', '戊戌', '庚申']
  return f
}
