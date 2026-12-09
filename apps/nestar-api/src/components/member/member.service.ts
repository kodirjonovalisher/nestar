import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Member } from '../../libs/dto/member/member';
import { LoginInput, MemberInput } from '../../libs/dto/member/member.input';
import { MemberStatus } from '../../libs/enums/member.enum';
import { Message } from '../../libs/enums/common.enum';

@Injectable()
export class MemberService {

    constructor(@InjectModel('Member') private readonly memberModel: Model<Member>) { }

    public async signup(input: MemberInput): Promise<Member> {
        // TO DO Hash password

        try {
            const result = await this.memberModel.create(input);
            // TO DO: Authenticate via  token

            return result;
        } catch (err) {
            console.log('Error , service.model:', err instanceof Error ? err.message : err);
            throw new BadRequestException(Message.USED_MEMBER_NICK_OR_NAME);
        }
    }

    public async login(input: LoginInput): Promise<Member> {
        const { memberNick, memberPassword } = input;
        const response: Member | null = await this.memberModel
            .findOne({ memberNick: memberNick })
            .select('+memberPassword')
            .exec();

        if (!response || response.memberStatus === MemberStatus.DELETE) {
            throw new InternalServerErrorException(Message.NO_MEMBER_NICK);
        } else if (response.memberStatus === MemberStatus.BLOCK) {
            throw new InternalServerErrorException(Message.BLOCKED_USER);
        }
        //TO DO: Compare password with hashed password 
        console.log("respones:", response);
        const isMatch = memberPassword === response.memberPassword;
        if (!isMatch) {
            throw new InternalServerErrorException(Message.WRONG_PASSWORD);
        }

        return response;
    }

    public async updateMember(): Promise<string> {
        return 'updateMember  executed!';
    }

    public async getMember(): Promise<string> {
        return 'getMember executed!';
    }
}
