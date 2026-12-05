import { makePrettierTool } from '../../utils/prettier-tool';

export default makePrettierTool({
  id: 'typescript-formatter',
  name: 'TypeScript Formatter',
  description: 'Format TypeScript, TSX (React) and modern JavaScript with Prettier: indentation, line wrapping, quotes, semicolons and trailing commas. Syntax errors show the line and column.',
  keywords: ['TypeScript / TSX Pretty Print (Prettier)', 'typescript formatter', 'ts beautifier', 'tsx formatter', 'prettier', 'react formatter', 'format typescript', 'javascript prettier'],
  langs: [
    { value: 'typescript', label: 'TypeScript (.ts)' },
    { value: 'tsx', label: 'TSX / React (.tsx)' },
    { value: 'babel', label: 'JavaScript / JSX (.js, .jsx)' },
  ],
  jsOptions: true,
  placeholder: 'interface User{id:number;name:string}\nexport const greet=(u:User):string=>{return `Hi ${u.name}`}',
  examples: [
    { label: 'Interface + function', input: 'interface User{id:number;name:string;tags?:string[]}\nexport async function load(id:number):Promise<User>{const r=await fetch(`/api/users/${id}`);if(!r.ok){throw new Error("not found")}return r.json()}' },
    { label: 'React component', input: 'export function Button({label,onClick}:{label:string;onClick:()=>void}){return <button className="btn" onClick={onClick}>{label}</button>}', options: { lang: 'tsx' } },
  ],
});
