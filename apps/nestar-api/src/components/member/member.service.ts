import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, ObjectId, Types } from 'mongoose';
import { Member } from '../../libs/dto/member/member';
import { LoginInput, MemberInput } from '../../libs/dto/member/member.input';
import { MemberStatus } from '../../libs/enums/member.enum';
import { Message } from '../../libs/enums/common.enum';
import { AuthService } from '../auth/auth.service';
import { MemberUpdate } from '../../libs/dto/member/member.update';
import { T } from '../../libs/types/common';

@Injectable()
export class MemberService {

    constructor(
        @InjectModel('Member') private readonly memberModel: Model<Member>,
        private readonly authService: AuthService) { }

    public async signup(input: MemberInput): Promise<Member> {
        // TO DO Hash password
        input.memberPassword = await this.authService.hashPassword(input.memberPassword);
        try {
            const result = await this.memberModel.create(input);
            // TO DO: Authenticate via  token
            result.accessToken = await this.authService.createToken(result); ``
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
        const isMatch = await this.authService.comparePassword(input.memberPassword, response.memberPassword);
        if (!isMatch) { throw new InternalServerErrorException(Message.WRONG_PASSWORD); }

        response.accessToken = await this.authService.createToken(response);
        return response;
    }

    public async updateMember(memberId: ObjectId, input: MemberUpdate): Promise<Member> {
        const result = await this.memberModel
            .findOneAndUpdate({ _id: memberId, memberStatus: MemberStatus.ACTIVE }, input, { new: true })
            .exec();

        if (!result) throw new InternalServerErrorException(Message.UPDATE_FAILED);

        result.accessToken = await this.authService.createToken(result);
        return result;
    }

    public async getMember(targetId: Types.ObjectId): Promise<Member> {
        const search: T = {
            _id: targetId,
            memberStatus: {
                $in: [MemberStatus.ACTIVE, MemberStatus.BLOCK],
            },
        };
        const result = await this.memberModel.findOne(search).exec();
        if (!result) throw new InternalServerErrorException(Message.NO_DATA_FOUND);
        return result;
    }

    public async getAllMembersByAdmin(): Promise<string> {
        return 'getAllMembersByAdmin  executed!';
    }

    public async updateMemberByAdmin(): Promise<string> {
        return 'updateMemberByAdmin executed!';
    }
}
