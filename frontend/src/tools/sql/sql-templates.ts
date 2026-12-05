import type { TextToolDefinition, ToolOptionValues } from '../types';

type SqlDialect = 'postgresql' | 'mysql' | 'mssql';

function buildStoredProcedure(dialect: SqlDialect, name: string): string {
  switch (dialect) {
    case 'mysql':
      return [
        'DELIMITER //',
        `CREATE PROCEDURE \`${name}\`(IN p_id INT)`,
        'BEGIN',
        '  SELECT * FROM users WHERE id = p_id;',
        'END //',
        'DELIMITER ;',
      ].join('\n');
    case 'mssql':
      return [
        `CREATE OR ALTER PROCEDURE dbo.[${name}]`,
        '  @Id INT',
        'AS',
        'BEGIN',
        '  SET NOCOUNT ON;',
        '  SELECT * FROM dbo.users WHERE id = @Id;',
        'END;',
        'GO',
      ].join('\n');
    case 'postgresql':
    default:
      return [
        `CREATE OR REPLACE PROCEDURE "${name}"(p_id INT)`,
        'LANGUAGE plpgsql',
        'AS $$',
        'BEGIN',
        '  -- Procedure body',
        '  PERFORM 1 FROM users WHERE id = p_id;',
        'END;',
        '$$;',
      ].join('\n');
  }
}

function buildDcl(
  type: 'grant' | 'revoke',
  dialect: SqlDialect,
  objectName: string,
  principal: string,
  privileges: string,
): string {
  const keyword = type === 'grant' ? 'GRANT' : 'REVOKE';
  const prep = type === 'grant' ? 'TO' : 'FROM';

  if (dialect === 'mysql') {
    return `${keyword} ${privileges} ON ${objectName} ${prep} '${principal}'@'%';`;
  }
  if (dialect === 'mssql') {
    return `${keyword} ${privileges} ON OBJECT::${objectName} ${prep} [${principal}];`;
  }
  return `${keyword} ${privileges} ON TABLE ${objectName} ${prep} ${principal};`;
}

const sqlTemplatesTool: TextToolDefinition = {
  id: 'sql-templates',
  name: 'SQL Procedure & Permission Templates',
  category: 'SQL',
  description:
    'Generate SQL Stored Procedure or GRANT / REVOKE permission templates for PostgreSQL, MySQL, and SQL Server.',
  keywords: ['SQL Templates (Procedures, Permissions)', 'sql stored procedure & dcl templates', 'sql', 'template', 'stored procedure', 'grant', 'revoke', 'dcl', 'permissions'],
  kind: 'text',
  generatorMode: true,
  inputLabel: 'Optional Notes (not required)',
  outputLabel: 'Generated SQL Template',
  inputPlaceholder: 'No input required — configure options below and run.',
  outputPlaceholder: 'CREATE OR REPLACE PROCEDURE ...',
  options: [
    {
      id: 'templateType',
      label: 'Template Type',
      type: 'select',
      defaultValue: 'stored-procedure',
      choices: [
        { value: 'stored-procedure', label: 'Stored Procedure' },
        { value: 'grant', label: 'GRANT Permissions' },
        { value: 'revoke', label: 'REVOKE Permissions' },
      ],
    },
    {
      id: 'dialect',
      label: 'SQL Dialect',
      type: 'select',
      defaultValue: 'postgresql',
      choices: [
        { value: 'postgresql', label: 'PostgreSQL' },
        { value: 'mysql', label: 'MySQL' },
        { value: 'mssql', label: 'SQL Server' },
      ],
    },
    {
      id: 'objectName',
      label: 'Procedure / Table Name',
      type: 'text',
      defaultValue: 'get_user_by_id',
      placeholder: 'get_user_by_id or public.users',
    },
    {
      id: 'principal', showWhen: { option: 'templateType', is: ['grant', 'revoke'] },
      label: 'User / role',
      type: 'text',
      defaultValue: 'app_user',
      placeholder: 'app_user',
    },
    {
      id: 'privileges', showWhen: { option: 'templateType', is: ['grant', 'revoke'] },
      label: 'Privileges',
      type: 'text',
      defaultValue: 'SELECT, INSERT, UPDATE',
      placeholder: 'SELECT, INSERT, UPDATE',
    },
  ],
  run(_input: string, options: ToolOptionValues) {
    const templateType =
      options.templateType === 'grant' || options.templateType === 'revoke'
        ? options.templateType
        : 'stored-procedure';
    const dialect: SqlDialect =
      options.dialect === 'mysql' || options.dialect === 'mssql'
        ? options.dialect
        : 'postgresql';
    const objectName =
      typeof options.objectName === 'string' ? options.objectName.trim() : '';

    if (!objectName) {
      return {
        output: '',
        error: 'Procedure / Table Name is required.',
      };
    }

    if (templateType === 'stored-procedure') {
      return {
        output: buildStoredProcedure(dialect, objectName),
        info: `Generated ${dialect} stored procedure template`,
      };
    }

    const principal =
      typeof options.principal === 'string' ? options.principal.trim() : '';
    const privileges =
      typeof options.privileges === 'string' ? options.privileges.trim() : '';

    if (!principal) {
      return {
        output: '',
        error: 'User / Role is required for GRANT/REVOKE templates.',
      };
    }
    if (!privileges) {
      return {
        output: '',
        error: 'Privileges are required for GRANT/REVOKE templates.',
      };
    }

    return {
      output: buildDcl(templateType, dialect, objectName, principal, privileges),
      info: `Generated ${dialect} ${templateType.toUpperCase()} template`,
    };
  },
};

export default sqlTemplatesTool;
