import { afterEach, describe, expect, it, vi } from 'vitest';
import { authService } from '../../src/modules/auth/auth.service';
import { tokenService } from '../../src/modules/auth/token.service';
import { User } from '../../src/modules/user/user.model';

const TARGET = '64b000000000000000000001';
const REQUESTER = { userId: '64b000000000000000000002', role: 'super_admin', branchId: null };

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
    await expect(authService.resetStaffPassword({ ...REQUESTER, userId: TARGET }, TARGET)).rejects.toMatchObject({
      code: 'CANNOT_RESET_SELF',
    });
    expect(find).not.toHaveBeenCalled();
  });

  it.each([
    ['an admin in the same branch', 'admin', '64b000000000000000000003', false],
    ['a mentor in another branch', 'mentor', '64b000000000000000000004', false],
    ['a mentor in the same branch', 'mentor', '64b000000000000000000003', true],
  ])('branch admin resetting %s', async (_label, role, branchId, allowed) => {
    const staff = new User({ _id: TARGET, role, firstName: 'T', lastName: 'S', phone: '1', branchId });
    const save = vi.spyOn(staff, 'save').mockResolvedValue(staff);
    vi.spyOn(User, 'findOne').mockResolvedValue(staff);
    vi.spyOn(tokenService, 'revokeAllUserTokens').mockResolvedValue();
    const call = authService.resetStaffPassword(
      { userId: REQUESTER.userId, role: 'admin', branchId: '64b000000000000000000003' },
      TARGET
    );
    if (allowed) await expect(call).resolves.toHaveProperty('temporaryPassword');
    else await expect(call).rejects.toMatchObject({ statusCode: 403 });
    expect(save).toHaveBeenCalledTimes(allowed ? 1 : 0);
  });
});
