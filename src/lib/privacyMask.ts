import { MasterVault } from '../types/vault';

export function maskVaultForAPI(vault: MasterVault): MasterVault {
  console.log('[Privacy Shield] Sensitive fields masked before API transmission');
  return {
    ...vault,
    personal: {
      ...vault.personal,
      phone: '[MASKED]',
      email: '[MASKED]',
    },
  };
}
