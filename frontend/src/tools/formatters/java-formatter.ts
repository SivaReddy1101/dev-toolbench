import { makePrettierTool } from '../../utils/prettier-tool';

export default makePrettierTool({
  id: 'java-formatter',
  name: 'Java Formatter',
  description: 'Format Java source (classes, records, generics, lambdas, annotations) with the Prettier Java plugin.',
  keywords: ['Java Pretty Print (Prettier)', 'java formatter', 'java beautifier', 'format java', 'prettier java', 'google java format'],
  tabWidth: 4,
  langs: [{ value: 'java', label: 'Java' }],
  placeholder: 'public class Hello{public static void main(String[] args){System.out.println("Hello");}}',
  examples: [{ label: 'Class', input: 'import java.util.*;public class Users{private final Map<Integer,String> names=new HashMap<>();public Optional<String> find(int id){return Optional.ofNullable(names.get(id));}public List<String> sorted(){return names.values().stream().sorted().toList();}}' }],
});
