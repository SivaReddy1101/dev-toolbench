import { describe, expect, it } from 'vitest';
import sqlTemplatesTool from './sql-templates';

describe('sql-templates', () => {
  it('generates stored procedure and GRANT/REVOKE templates', async () => {
    const proc = await sqlTemplatesTool.run('', {
      templateType: 'stored-procedure',
      dialect: 'mysql',
      objectName: 'sync_users',
      principal: 'app_user',
      privileges: 'SELECT',
    });
    expect(proc.error).toBeUndefined();
    expect(proc.output).toContain('CREATE PROCEDURE `sync_users`(IN p_id INT)');

    const grant = await sqlTemplatesTool.run('', {
      templateType: 'grant',
      dialect: 'postgresql',
      objectName: 'users',
      principal: 'readonly_role',
      privileges: 'SELECT',
    });
    expect(grant.error).toBeUndefined();
    expect(grant.output).toBe(
      'GRANT SELECT ON TABLE users TO readonly_role;',
    );
  });

  it('returns an error when required objectName or principal is missing', async () => {
    const missingObj = await sqlTemplatesTool.run('', {
      templateType: 'stored-procedure',
      dialect: 'postgresql',
      objectName: '  ',
      principal: 'app_user',
      privileges: 'SELECT',
    });
    expect(missingObj.output).toBe('');
    expect(missingObj.error).toMatch(/Procedure \/ Table Name is required/);

    const missingPrincipal = await sqlTemplatesTool.run('', {
      templateType: 'revoke',
      dialect: 'postgresql',
      objectName: 'users',
      principal: '',
      privileges: 'SELECT',
    });
    expect(missingPrincipal.output).toBe('');
    expect(missingPrincipal.error).toMatch(/User \/ Role is required/);
  });
});
