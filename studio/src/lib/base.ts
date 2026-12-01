/**
 * base.ts — public 폴더 자산(/avatars, /fonts …) 경로에 배포 base를 붙입니다.
 * 루트 배포(base `/`)에서는 그대로, GitHub Pages 서브패스 배포(PAGES_BASE=/nayun-saju-app/)에서도
 * 같은 코드로 자산을 찾을 수 있게 합니다.
 */
export function asset(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  return `${base.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;
}
