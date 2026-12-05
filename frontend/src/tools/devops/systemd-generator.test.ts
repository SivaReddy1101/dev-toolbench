import { describe, expect, it } from 'vitest';
import { getDefaultOptions } from '../types';
import systemdGenerator from './systemd-generator';

describe('systemd-generator', () => {
  it('generates a valid systemd unit file', async () => {
    const res = await systemdGenerator.run('', getDefaultOptions(systemdGenerator));
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('[Unit]');
    expect(res.output).toContain('[Service]');
    expect(res.output).toContain('ExecStart=/usr/bin/node /opt/my-app/dist/index.js');
    expect(res.output).toContain('WantedBy=multi-user.target');
  });

  it('returns an error when ExecStart is empty', async () => {
    const res = await systemdGenerator.run('', {
      ...getDefaultOptions(systemdGenerator),
      execStart: '  ',
    });
    expect(res.error).toBeTruthy();
    expect(res.output).toBe('');
  });
});
