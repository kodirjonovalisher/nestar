import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Member } from '../../libs/dto/member/member';
import { PropertyInput } from '../../libs/dto/property/property.input';
import { Property } from '../../libs/dto/property/property';
import { Message } from '../../libs/enums/common.enum';
import { MemberService } from '../member/member.service';
import { PropertyStatus } from '../../libs/enums/property.enum';
import { ViewGroup } from '../../libs/enums/view.enum';

import { StatisticModifier, T } from '../../libs/types/common';
import { ViewService } from '../view/view.service';

@Injectable()
export class PropertyService {

    constructor(@InjectModel('Property') private readonly propertyModel: Model<Property>,
        private readonly memberService: MemberService,
        private readonly viewService: ViewService,
    ) { }

    public async createProperty(input: PropertyInput): Promise<Property> {
        try {
            const result = await this.propertyModel.create(input);
            // increase memberProperties
            await this.memberService.memberStatusEditor({
                // @ts-ignore
                _id: result.memberId,
                targetKey: 'memberProperties',
                modifier: 1,
            });
            return result;
        } catch (err) {
            console.log("Error, Sevice.model:", err instanceof Error ? err.message : err);
            throw new BadRequestException(Message.CREATE_FAILED);
        }
    }

    public async getProperty(
        memberId: Types.ObjectId,
        propertyId: Types.ObjectId,
    ): Promise<Property> {
        const search: T = {
            _id: propertyId,
            propertyStatus: PropertyStatus.ACTIVE,
        };

        const targetProperty = await this.propertyModel
            .findOne(search)
            .lean<Property>()
            .exec();

        if (!targetProperty) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

        if (memberId) {
            const viewInput = {
                memberId: memberId,
                viewRefId: propertyId,
                viewGroup: ViewGroup.PROPERTY,
            };

            const newView = await this.viewService.recordView(viewInput);

            if (newView) {
                await this.propertyStatsEditor({
                    _id: propertyId,
                    targetKey: 'propertyViews',
                    modifier: 1,
                });

                targetProperty.propertyViews++;
            }

            // meLiked
        }

        targetProperty.memberData = await this.memberService.getMember(
            // @ts-ignore
            null,
            targetProperty.memberId,
        );

        return targetProperty;
    }

    public async propertyStatsEditor(input: StatisticModifier): Promise<Property> {
        const { _id, targetKey, modifier } = input;

        return (await this.propertyModel
            .findByIdAndUpdate(
                _id,
                // @ts-ignore
                { $inc: { [targetKey]: modifier } },
                {
                    new: true,
                },
            )
            .exec()) as unknown as Property;
    }

}
