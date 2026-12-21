import { LayoutType } from "@next.client/shared";

export type FrameTopicDto = {
    topicId: number;
    topicName: string;
    layoutType: LayoutType;
}

export type Frame = {
    frameId:  number;
    branchCode?: string;
    branchName?: string;
    frameName: string;
    topics: FrameTopicDto[];
    subject: string;
    background: string;
    overlay: string;
    /** FrameDto.CreatedAt. */
    createdAt?: string;
    /** @deprecated tên cũ, backend trả createdAt. */
    createAt?: string;
}

export type FrameOptions = {
    frameId: number;
    frameName: string;
}