import { afterEach, describe, expect, it, vi } from 'vitest';
import { authService } from '../../src/modules/auth/auth.service';
import { tokenService } from '../../src/modules/auth/token.service';
import { User } from '../../src/modules/user/user.model';

const TARGET = '64b000000000000000000001';
const REQUESTER = '64b000000000000000000002';

afterEach(() => vi.restoreAllMocks());

describe('resetStaffPassword', () => {
  it('sets a policy-compliant temporary password, forces a change and revokes sessions', async () => {
    const staff = new User({
      _id: TARGET,
      role: 'admin',
      firstName: 'Test',
      lastName: 'Admin',
      phone: '+2348000000000',
      email: 'test@example.com',
      branchId: '64b000000000000000000003',
    });
    const save = vi.spyOn(staff, 'save').mockResolvedValue(staff);
    const find = vi.spyOn(User, 'findOne').mockResolvedValue(staff);
    const revoke = vi.spyOn(tokenService, 'revokeAllUserTokens').mockResolvedValue();

    const result = await authService.resetStaffPassword(REQUESTER, TARGET);

    expect(result.temporaryPassword).toMatch(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/);
    expect(staff.passwordHash).toBe(result.temporaryPassword);
    expect(staff.mustChangePassword).toBe(true);
    expect(save).toHaveBeenCalledOnce();
    expect(revoke).toHaveBeenCalledWith(TARGET);
    expect(find.mock.calls[0][0]).toMatchObject({
      role: { $in: ['admin', 'mentor', 'super_admin'] },
      isActive: true,
    });
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it('refuses to reset the requester\'s own password', async () => {
    const find = vi.spyOn(User, 'findOne');
    await expect(authService.resetStaffPassword(TARGET, TARGET)).rejects.toMatchObject({
      code: 'CANNOT_RESET_SELF',
    });
    expect(find).not.toHaveBeenCalled();
  });
});
