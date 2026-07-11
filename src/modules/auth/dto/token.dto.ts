import { IsString, MinLength } from 'class-validator';

export class TokenDto {
  @IsString()
  @MinLength(40)
  token!: string;
}
