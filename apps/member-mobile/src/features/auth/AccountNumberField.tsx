import { useTranslation } from 'react-i18next';

import { TextField } from '@my-people/mobile-ui';

import { TextAction } from '@/features/identity/parts';

import type { IdNumber } from './IdRouteFields';

const NIC = /^(\d{12}|\d{9}[VvXx])$/;
/** Letters anywhere except a NIC's final V or X: only a passport number looks like this. */
const PASSPORT_LIKE = /[A-Za-z]/;

export type AccountText = { text: string; country: string; passport: boolean };

export const EMPTY_ACCOUNT: AccountText = { text: '', country: '', passport: false };

/** Whether the issuing country is asked for: the member said it is a passport, or the number cannot be a NIC. */
function isPassport(value: AccountText): boolean {
  const number = value.text.trim();
  return value.passport || (PASSPORT_LIKE.test(number) && !NIC.test(number));
}

/** The API's account fields: a NIC, or a passport number and its issuing country. */
export function readAccountNumber(value: AccountText): IdNumber {
  const number = value.text.trim();
  return isPassport(value) ? { route: 'passport', number, country: value.country.trim() } : { route: 'nic', number, country: '' };
}

/** Ready to send: a NIC in its 12-digit or old form, or a passport number with its three-letter country. */
export function accountNumberReady(value: AccountText): boolean {
  const id = readAccountNumber(value);
  return id.route === 'nic' ? NIC.test(id.number) : id.number !== '' && id.country.length === 3;
}

type Props = {
  value: AccountText;
  onChange: (value: AccountText) => void;
  editable?: boolean;
};

/**
 * A16's single "NIC or passport number" box, as Figma draws it. A passport's issuing country is asked
 * for only when the member says it is a passport or the number has letters, so a NIC member sees one field.
 */
export function AccountNumberField({ value, onChange, editable = true }: Props) {
  const { t } = useTranslation();
  const passport = isPassport(value);
  return (
    <>
      <TextField
        label={t('m.recover.accountNumber')}
        hint={passport || !editable ? undefined : t('m.signIn.nicHint')}
        value={value.text}
        onChangeText={(text) => onChange({ ...value, text })}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        editable={editable}
      />
      {passport ? (
        <>
          <TextField
            label={t('m.signIn.countryLabel')}
            hint={t('m.signIn.countryHint')}
            value={value.country}
            onChangeText={(country) => onChange({ ...value, country: country.toUpperCase() })}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={3}
            editable={editable}
          />
          {value.passport && editable ? (
            <TextAction label={t('m.recover.useNic')} size={13} onPress={() => onChange({ ...value, passport: false, country: '' })} />
          ) : null}
        </>
      ) : editable ? (
        <TextAction label={t('m.recover.usePassport')} size={13} onPress={() => onChange({ ...value, passport: true })} />
      ) : null}
    </>
  );
}
