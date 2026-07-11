import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RegisterDto } from '../dto/register.dto';

 describe('RegisterDto', () => {
  it('accepts a strong registration payload and normalizes email', async () => {
    const dto = plainToInstance(RegisterDto, {
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: '  ADA@EXAMPLE.COM ',
      password: 'A-strong-password1',
    });

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
    expect(dto.email).toBe('ada@example.com');
  });

  it('rejects a weak password', async () => {
    const dto = plainToInstance(RegisterDto, {
      email: 'user@example.com',
      password: 'password',
    });

    const errors = await validate(dto);
    expect(errors.some((error) => error.property === 'password')).toBe(true);
  });
});
