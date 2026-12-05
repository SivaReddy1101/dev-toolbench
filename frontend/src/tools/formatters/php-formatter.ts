import { makePrettierTool } from '../../utils/prettier-tool';

export default makePrettierTool({
  id: 'php-formatter',
  name: 'PHP Formatter',
  description: 'Format PHP code (classes, functions, arrays, mixed HTML/PHP) with Prettier’s PHP plugin, close to PSR-12 style.',
  keywords: ['PHP Pretty Print (Prettier)', 'php formatter', 'php beautifier', 'format php', 'psr-12', 'prettier php'],
  tabWidth: 4,
  langs: [{ value: 'php', label: 'PHP' }],
  placeholder: '<?php\nclass User{public function __construct(private int $id,private string $name){}\npublic function greet():string{return "Hi ".$this->name;}}',
  examples: [{ label: 'Class', input: '<?php\nnamespace App;\nclass User{public function __construct(private int $id,private string $name){}\npublic function greet():string{if($this->id>0){return "Hi ".$this->name;}return "Hi";}\npublic static function all():array{return [new User(1,"Ann"),new User(2,"Bob")];}}' }],
});
