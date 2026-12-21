import { LayoutType } from "@next.client/shared";

export type Topic = {
    topicId: number;
    topicName: string;
    branchCode?: string;
    frameCount: number;
    frameIds: number[];
    layoutType: LayoutType;
    createAt: string;
    frames: TopicFrameDto[];
    /** URL ảnh đại diện do backend lưu. */
    avatar?: string;
    base64Avatar?: string;
}

export type TopicOptions = {
    topicName: string;
    topicId: number;
}

export type TopicFrameDto = {
    frameId: number;
    frameName: string;
}