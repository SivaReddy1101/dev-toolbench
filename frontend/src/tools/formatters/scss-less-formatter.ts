import { makePrettierTool } from '../../utils/prettier-tool';

export default makePrettierTool({
  id: 'scss-less-formatter',
  name: 'SCSS & LESS Formatter',
  description: 'Format SCSS and LESS stylesheets (nesting, variables, mixins, @use/@include) with Prettier.',
  keywords: ['SCSS / Sass / LESS Pretty Print (Prettier)', 'scss formatter', 'sass beautifier', 'less formatter', 'format scss', 'prettier css', 'stylesheet formatter'],
  langs: [
    { value: 'scss', label: 'SCSS (.scss)' },
    { value: 'less', label: 'LESS (.less)' },
    { value: 'css', label: 'CSS (.css)' },
  ],
  placeholder: '$primary:#336699;.card{padding:1rem;&:hover{color:darken($primary,10%)}.title{font-weight:600}}',
  examples: [
    { label: 'SCSS', input: '@use "sass:math";$primary:#336699;@mixin card($pad:1rem){padding:$pad;border-radius:8px}.card{@include card;&:hover{color:darken($primary,10%)}.title{font-size:math.div(18px,16px)*1rem}}' },
    { label: 'LESS', input: '@primary:#336699;.mixin(@r:4px){border-radius:@r}.box{.mixin(8px);color:@primary;&:hover{color:lighten(@primary,10%)}}', options: { lang: 'less' } },
  ],
});
