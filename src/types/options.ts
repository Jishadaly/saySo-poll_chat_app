export interface IOptionVoter {
    email?: string;
    username?: string;
    profile?: string;
}

export interface IOption {
    _id: string;
    text: string;
    poll: string;
    votedUsers: IOptionVoter[];
    voteCount: number;
    percentage: number;
}