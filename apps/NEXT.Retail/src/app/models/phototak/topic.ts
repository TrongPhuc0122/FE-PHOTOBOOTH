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
}

export type TopicOptions = {
    topicName: string;
    topicId: number;
}

export type TopicFrameDto = {
    frameId: number;
    frameName: string;
}